<!--
  ===========================================================
  WAVEFORM SEEK BAR
  ===========================================================
  WHAT — the shape of a whole song, which you click or drag to move through it.
  FEATURES
    • Shows the loud and quiet parts before you press play
    • Colours the part you have heard
  ACCESSIBILITY — a real range input: mouse, touch and keyboard
    (←/→ 5s, PageUp/Down 30s, Home/End).
  DEPENDENCIES — none.
  USAGE
    <audio bind:this={audio} src="/song.mp3" preload="metadata"></audio>
    <WaveformSeekBar {audio} />
  PROPS
    | Prop   | Type             | Default | Description              |
    | audio  | HTMLAudioElement | —       | The <audio> to move in   |
    | height | number           | 72      | Height in pixels         |
    | class  | string           | ''      | Extra classes            |
  COLOURS — --wfsb-bar, --wfsb-progress, --wfsb-error
  ===========================================================
-->
<script lang="ts" module>
	export interface WaveformSeekBarProps {
		/** The <audio> element to move through. */
		audio: HTMLAudioElement | undefined;
		/** Height in pixels. */
		height?: number;
		class?: string;
	}
</script>

<script lang="ts">
	let { audio, height = 72, class: extraClass = '' }: WaveformSeekBarProps = $props();

	const BARS = 80;
	const FLAT = Array<number>(BARS).fill(0.15);
	// Flat until the song has been read. It stays flat if it cannot be, and seeking still works.
	let peaks = $state.raw(FLAT);
	let time = $state(0);
	let duration = $state(0);
	let failed = $state(false);

	// Read the whole file and keep the loudest moment in each slice of it.
	async function readShape(url: string, signal: AbortSignal) {
		try {
			const file = await fetch(url, { signal });
			// An "offline" context only decodes, so no click is needed and nothing plays.
			const decoder = new OfflineAudioContext(1, 1, 44100);
			const samples = (await decoder.decodeAudioData(await file.arrayBuffer())).getChannelData(0);
			const slice = Math.floor(samples.length / BARS);
			const loudest = Array.from({ length: BARS }, (_, bar) => {
				let peak = 0;
				for (let i = bar * slice; i < (bar + 1) * slice; i++) peak = Math.max(peak, Math.abs(samples[i]));
				return peak;
			});
			const top = Math.max(...loudest) || 1;
			if (!signal.aborted) peaks = loudest.map((peak) => Math.max(0.08, peak / top));
		} catch {
			// Another site may not let us read its file. The flat bar is the fallback.
		}
	}

	$effect(() => {
		if (!audio) return;
		const player = audio;
		const stop = new AbortController();
		let loaded = '';
		let reading: AbortController | undefined;

		const update = () => {
			time = player.currentTime;
			duration = player.duration || 0;
			failed = !!player.error;
			if (failed) {
				// Don't leave the last song's shape next to "there is nothing to show".
				reading?.abort();
				loaded = '';
				peaks = FLAT;
			} else if (player.currentSrc && player.currentSrc !== loaded) {
				loaded = player.currentSrc;
				// A new song: forget the old one, even if it is still being read.
				reading?.abort();
				reading = new AbortController();
				peaks = FLAT;
				readShape(loaded, reading.signal);
			}
		};

		for (const name of ['loadedmetadata', 'timeupdate', 'seeked', 'emptied', 'error']) {
			player.addEventListener(name, update, { signal: stop.signal });
		}
		update();
		return () => {
			stop.abort();
			reading?.abort();
		};
	});

	function seek(seconds: number) {
		if (!audio || !Number.isFinite(audio.duration)) return;
		audio.currentTime = Math.min(audio.duration, Math.max(0, seconds));
		time = audio.currentTime;
	}

	// A finger moves the slider as soon as it lands. If it turns out to be scrolling the
	// page, the browser sends pointercancel, and we put the song back where it was.
	let landedAt = 0;

	// The browser's own arrow steps are too small to hear, so choose our own.
	function onkeydown(event: KeyboardEvent) {
		const jumps: Record<string, number> = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -30, PageUp: 30 };
		if (event.key in jumps) seek(time + jumps[event.key]);
		else if (event.key === 'Home') seek(0);
		else if (event.key === 'End') seek(duration);
		else return;
		event.preventDefault();
	}

	const clock = (seconds: number) =>
		`${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

	const heard = $derived(duration ? (time / duration) * BARS : 0);
</script>

<div class="waveform-seek {extraClass}">
	<div class="track" style:height="{height}px">
		{#each peaks as peak, i (i)}
			<span class={['bar', i < heard && 'heard']} style:height="{Math.round(peak * 100)}%" aria-hidden="true"></span>
		{/each}
		<!-- Invisible, on top: the browser handles clicking, dragging and screen readers. -->
		<input
			type="range"
			min="0"
			max={duration}
			step="any"
			value={time}
			aria-label="Seek audio"
			aria-valuetext="{clock(time)} of {clock(duration)}"
			oninput={(event) => seek(event.currentTarget.valueAsNumber)}
			{onkeydown}
			onpointerdown={() => (landedAt = time)}
			onpointercancel={() => seek(landedAt)}
		/>
	</div>
	{#if failed}
		<p role="alert">This audio file failed to load, so there is nothing to show or play.</p>
	{/if}
</div>

<style>
	.waveform-seek {
		width: 100%;
		color-scheme: light dark;
	}

	:global([data-theme='light']) .waveform-seek { color-scheme: light; }
	:global([data-theme='dark']) .waveform-seek { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .waveform-seek { color-scheme: light; }

	.track {
		position: relative;
		display: flex;
		align-items: center;
		gap: 1px;
	}

	.bar {
		flex: 1;
		min-width: 0;
		border-radius: 99px;
		background: var(--wfsb-bar, light-dark(#cbd5e1, #475569));
		transition: height 0.5s cubic-bezier(0.3, 1.6, 0.5, 1), background-color 0.2s;
	}

	.bar.heard {
		background: var(--wfsb-progress, light-dark(#2563eb, #60a5fa));
	}

	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
		touch-action: pan-y; /* Sideways moves through the song. Up and down scrolls the page. */
	}

	.track:has(input:focus-visible) {
		outline: 2px solid var(--wfsb-progress, #2563eb);
		outline-offset: 4px;
		border-radius: 4px;
	}

	/* Older browsers without :has() still need to show where the keyboard is. */
	@supports not selector(:has(*)) {
		.track:focus-within {
			outline: 2px solid var(--wfsb-progress, #2563eb);
			outline-offset: 4px;
		}
	}

	p {
		margin: 0.5rem 0 0;
		font-size: 0.85rem;
		color: var(--wfsb-error, light-dark(#b91c1c, #f87171));
	}

	@media (prefers-reduced-motion: reduce) {
		.bar {
			transition: none;
		}
	}
</style>
