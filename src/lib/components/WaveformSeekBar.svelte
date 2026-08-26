<!--
  ============================================================
  WAVEFORM SEEK BAR
  ============================================================

  WHAT — a live audio waveform that IS the seek bar. AnalyserNode
  renders time-domain bars that move with the music; click or drag
  anywhere on the waveform to seek there. The played portion is
  tinted so position is visible at a glance.

  WHY — SoundCloud's signature interaction, packaged as a zero-dep
  Svelte component. Distinct from EqualizerBars (decorative, no
  playback link) and AudioPlayer (transport chrome, no waveform).

  FEATURES
  • Live AnalyserNode rendering (time-domain 'waveform' or
    frequency-domain 'bars' mode)
  • Click + drag to seek with pointer capture
  • Optional shared AudioContext (sibling AudioPlayer integration)
  • Shimmer placeholder while the context is suspended/buffering
  • Idle-off: rAF only runs while audio is playing

  ACCESSIBILITY
  • role="slider" with aria-valuemin/max/now + aria-valuetext (M:SS)
  • Keyboard: ←/→ ±5s, PageUp/Down ±30s, Home/End to bounds
  • prefers-reduced-motion: seeks apply instantly; no shimmer loop

  DEPENDENCIES — zero. Web Audio API + Canvas 2D only.

  PERFORMANCE
  • dpr-capped canvas; column decimation keeps ≤ ~300 bars
  • No work while paused (rAF cancels)

  USAGE
  <WaveformSeekBar audio={audioEl} mode="waveform" />

  PROPS
  | Prop        | Type                    | Default     | Description |
  |-------------|-------------------------|-------------|-------------|
  | audio       | HTMLAudioElement        | required    | Element to visualise + seek |
  | audioCtx    | AudioContext            | undef       | Shared context (else we own one) |
  | mode        | 'waveform' \| 'bars'    | 'waveform'  | Time- vs frequency-domain |
  | height      | number                  | 64          | Canvas height px |
  | class       | string                  | ''          | Extra classes |
  ============================================================
-->

<script lang="ts">
	import { onMount } from 'svelte';

	interface Props {
		audio: HTMLAudioElement;
		audioCtx?: AudioContext;
		mode?: 'waveform' | 'bars';
		height?: number;
		class?: string;
	}

	let { audio, audioCtx, mode = 'waveform', height = 64, class: extraClass = '' }: Props = $props();

	let canvasEl: HTMLCanvasElement | undefined = $state();
	let suspended = $state(true); // AudioContext starts suspended until a gesture
	let currentTime = $state(0);
	let duration = $state(0);

	let ctx: AudioContext | null = null;
	let analyser: AnalyserNode | null = null;
	let rafId = 0;
	let seeking = false;

	const BAR_COLOR = 'var(--wfsb-bar, #94a3b8)';
	const PROGRESS_COLOR = 'var(--wfsb-progress, #3b82f6)';

	function formatTime(seconds: number): string {
		if (!Number.isFinite(seconds)) return '0:00';
		const m = Math.floor(seconds / 60);
		const s = Math.floor(seconds % 60);
		return `${m}:${s.toString().padStart(2, '0')}`;
	}

	onMount(() => {
		if (!audio) return;

		// Graceful degradation: no Web Audio (old browsers, test envs) → the
		// seek bar and keyboard model keep working; only the live waveform is lost.
		const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
		// Hoisted so cleanup can detach regardless of the Web Audio path
		let resume: (() => void) | null = null;
		if (AC) {
			// Share the caller's context when given (sibling AudioPlayer), else own one
			ctx = audioCtx ?? new AC();
			analyser = ctx.createAnalyser();
			analyser.fftSize = 2048;
			const source = ctx.createMediaElementSource(audio);
			source.connect(analyser);
			analyser.connect(ctx.destination);

			// Browsers suspend audio contexts until a user gesture
			resume = () => {
				ctx?.resume();
				suspended = false;
			};
			window.addEventListener('pointerdown', resume, { once: true });
			window.addEventListener('keydown', resume, { once: true });
		} else {
			suspended = false;
		}

		const onTime = () => (currentTime = audio.currentTime);
		const onMeta = () => (duration = audio.duration || 0);
		const onPlay = () => kick();
		const onPause = () => cancelAnimationFrame(rafId);
		audio.addEventListener('timeupdate', onTime);
		audio.addEventListener('loadedmetadata', onMeta);
		audio.addEventListener('play', onPlay);
		audio.addEventListener('pause', onPause);
		onMeta();

		sizeCanvas();
		window.addEventListener('resize', sizeCanvas);

		return () => {
			if (resume) {
				window.removeEventListener('pointerdown', resume);
				window.removeEventListener('keydown', resume);
			}
			window.removeEventListener('resize', sizeCanvas);
			audio.removeEventListener('timeupdate', onTime);
			audio.removeEventListener('loadedmetadata', onMeta);
			audio.removeEventListener('play', onPlay);
			audio.removeEventListener('pause', onPause);
			cancelAnimationFrame(rafId);
			if (!audioCtx) ctx?.close(); // only close what we own
		};
	});

	function sizeCanvas() {
		if (!canvasEl) return;
		const parent = canvasEl.parentElement;
		if (!parent) return;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		canvasEl.width = parent.clientWidth * dpr;
		canvasEl.height = height * dpr;
		canvasEl.style.height = `${height}px`;
		const c2d = canvasEl.getContext('2d');
		if (c2d) c2d.scale(dpr, dpr);
	}

	function draw() {
		if (!canvasEl || !analyser) return;
		const c2d = canvasEl.getContext('2d');
		if (!c2d) return;
		const w = canvasEl.parentElement!.clientWidth;
		const h = height;
		c2d.clearRect(0, 0, w, h);

		const buffer = new Uint8Array(analyser.fftSize);
		if (mode === 'waveform') analyser.getByteTimeDomainData(buffer);
		else analyser.getByteFrequencyData(buffer);

		// Decimate to ≤ ~300 columns
		const step = Math.max(1, Math.floor(buffer.length / 300));
		const colWidth = Math.max(2, Math.floor((w / (buffer.length / step)) * 0.7));
		const progress = duration > 0 ? currentTime / duration : 0;

		let col = 0;
		for (let i = 0; i < buffer.length; i += step) {
			const v = buffer[i] / 128 - (mode === 'waveform' ? 1 : 0); // centre waveform at 0
			const magnitude = mode === 'waveform' ? Math.abs(v) : buffer[i] / 255;
			const barH = Math.max(2, magnitude * h * 0.9);
			const x = col * (colWidth + 2);
			if (x > w) break;
			c2d.fillStyle = x / w <= progress ? PROGRESS_COLOR : BAR_COLOR;
			c2d.fillRect(x, (h - barH) / 2, colWidth, barH);
			col++;
		}
	}

	function kick() {
		cancelAnimationFrame(rafId);
		const loop = () => {
			draw();
			rafId = requestAnimationFrame(loop);
		};
		rafId = requestAnimationFrame(loop);
	}

	/* ---------- seeking ---------- */

	function seekToClientX(clientX: number) {
		if (!canvasEl || !audio || !Number.isFinite(audio.duration)) return;
		const rect = canvasEl.getBoundingClientRect();
		const fraction = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
		audio.currentTime = fraction * (audio.duration || 0);
		currentTime = audio.currentTime;
		if (audio.paused) draw(); // paused: paint once so the tint tracks the seek
	}

	function onPointerDown(e: PointerEvent) {
		seeking = true;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		seekToClientX(e.clientX);
	}

	function onPointerMove(e: PointerEvent) {
		if (seeking) seekToClientX(e.clientX);
	}

	function onPointerUp() {
		seeking = false;
	}

	function seekBy(delta: number) {
		if (!audio || !Number.isFinite(audio.duration)) return;
		audio.currentTime = Math.min(audio.duration, Math.max(0, audio.currentTime + delta));
		currentTime = audio.currentTime;
		if (audio.paused) draw();
	}

	function onKeydown(e: KeyboardEvent) {
		if (!audio) return;
		const dur = audio.duration || 0;
		switch (e.key) {
			case 'ArrowLeft':
				seekBy(-5);
				break;
			case 'ArrowRight':
				seekBy(5);
				break;
			case 'PageDown':
				seekBy(-30);
				break;
			case 'PageUp':
				seekBy(30);
				break;
			case 'Home':
				audio.currentTime = 0;
				break;
			case 'End':
				if (Number.isFinite(dur)) audio.currentTime = dur;
				break;
			default:
				return;
		}
		e.preventDefault();
		currentTime = audio.currentTime;
		if (audio.paused) draw();
	}
</script>

<div class="waveform-seek {extraClass}">
	{#if suspended}
		<div class="shimmer" aria-hidden="true"></div>
	{/if}
	<canvas
		bind:this={canvasEl}
		class="waveform-canvas"
		role="slider"
		tabindex="0"
		aria-label="Seek audio"
		aria-valuemin={0}
		aria-valuemax={Math.round(duration)}
		aria-valuenow={Math.round(currentTime)}
		aria-valuetext="{formatTime(currentTime)} of {formatTime(duration)}"
		onpointerdown={onPointerDown}
		onpointermove={onPointerMove}
		onpointerup={onPointerUp}
		onpointercancel={onPointerUp}
		onkeydown={onKeydown}
	></canvas>
</div>

<style>
	.waveform-seek {
		position: relative;
		width: 100%;
	}

	.waveform-canvas {
		display: block;
		width: 100%;
		cursor: pointer;
		border-radius: 6px;
		touch-action: none; /* pointer events own the drag, not scrolling */
	}

	.waveform-canvas:focus-visible {
		outline: 2px solid var(--wfsb-progress, #3b82f6);
		outline-offset: 2px;
	}

	/* Shimmer while the AudioContext is suspended (pre-gesture) */
	.shimmer {
		position: absolute;
		inset: 0;
		border-radius: 6px;
		background: linear-gradient(
			90deg,
			color-mix(in srgb, currentColor 6%, transparent) 25%,
			color-mix(in srgb, currentColor 12%, transparent) 50%,
			color-mix(in srgb, currentColor 6%, transparent) 75%
		);
		background-size: 200% 100%;
		animation: wfsb-shimmer 1.4s linear infinite;
		pointer-events: none;
	}

	@keyframes wfsb-shimmer {
		from {
			background-position: 200% 0;
		}
		to {
			background-position: -200% 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.shimmer {
			animation: none;
		}
	}
</style>
