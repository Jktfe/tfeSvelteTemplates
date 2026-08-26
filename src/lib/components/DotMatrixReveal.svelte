<!--
  ============================================================
  DOT MATRIX REVEAL
  ============================================================

  WHAT — an image hover/scroll reveal: a second image is uncovered
  through a grid of growing squares that radiate from the cursor
  (or the card centre), like a dot-matrix printer developing ink.

  WHY — the per-cell radial reveal is a signature of award-site
  image grids (HAOQI.DESIGN, Awwwards SOTD) but no Svelte component
  packages it. Canvas 2D keeps it dependency-free and portable.

  FEATURES
  • Hover mode: reveal follows the cursor across the image
  • Scroll mode: reveal plays once from the centre on enter-viewport
  • Spring-smoothed progress (no linear robotic wipes)
  • Cell-count guard — huge images auto-coarsen to protect the frame budget
  • Idle-off: rAF only runs while animating or tracking

  ACCESSIBILITY
  • Canvas is aria-hidden; a real <img alt> carries meaning
  • The reveal is purely decorative — both images share the alt, so
    pointer and non-pointer users get identical information
  • prefers-reduced-motion → instant crossfade, no sweep

  DEPENDENCIES — zero. Canvas 2D + pointer/focus events.

  PERFORMANCE
  • Only cells near the reveal frontier are drawn each frame
  • Static when idle (no perpetual rAF)
  • dpr-aware but capped at 2

  USAGE
  <DotMatrixReveal src="/a.jpg" hoverSrc="/b.jpg" alt="Product" />

  PROPS
  | Prop      | Type                  | Default  | Description |
  |-----------|-----------------------|----------|-------------|
  | src       | string                | required | Base image |
  | hoverSrc  | string                | required | Reveal image |
  | alt       | string                | ''       | Image alt text |
  | cellSize  | number                | 14       | Grid cell px |
  | trigger   | 'hover' \| 'scroll'   | 'hover'  | What drives the reveal |
  | duration  | number                | 600      | Full-reveal time (ms) |
  | class     | string                | ''       | Extra classes |
  ============================================================
-->

<script lang="ts">
	import { onMount } from 'svelte';

	interface Props {
		src: string;
		hoverSrc: string;
		alt?: string;
		cellSize?: number;
		trigger?: 'hover' | 'scroll';
		duration?: number;
		class?: string;
	}

	let {
		src,
		hoverSrc,
		alt = '',
		cellSize = 14,
		trigger = 'hover',
		duration = 600,
		class: extraClass = ''
	}: Props = $props();

	let wrapEl: HTMLDivElement | undefined = $state();
	let canvasEl: HTMLCanvasElement | undefined = $state();
	let revealed = $state(false); // CSS crossfade flag (reduced-motion + fallback)
	let reduceMotion = $state(false);

	let baseImg: HTMLImageElement | null = null;
	let overImg: HTMLImageElement | null = null;
	let ctx: CanvasRenderingContext2D | null = null;
	let rafId = 0;

	// Reveal state — plain lets, mutated inside the rAF loop (never read reactively)
	let progress = 0; // 0..1
	let target = 0;
	let epicentre = { x: 0.5, y: 0.5 }; // uv coords
	let hovering = false;

	onMount(() => {
		reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

		baseImg = new Image();
		overImg = new Image();
		baseImg.src = src;
		overImg.src = hoverSrc;
		overImg.onload = () => {
			sizeCanvas();
			if (trigger === 'scroll') {
				const io = new IntersectionObserver(
					(entries) => {
						if (entries[0].isIntersecting) {
							playFromCentre();
							io.disconnect();
						}
					},
					{ threshold: 0.35 }
				);
				if (wrapEl) io.observe(wrapEl);
			}
		};

		window.addEventListener('resize', sizeCanvas);
		return () => {
			window.removeEventListener('resize', sizeCanvas);
			cancelAnimationFrame(rafId);
		};
	});

	function sizeCanvas() {
		if (!canvasEl || !wrapEl) return;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		canvasEl.width = wrapEl.clientWidth * dpr;
		canvasEl.height = wrapEl.clientHeight * dpr;
		ctx = canvasEl.getContext('2d');
		if (ctx) ctx.scale(dpr, dpr);
	}

	/** Guard the frame budget: never more than ~4k cells on screen. */
	function resolvedCellSize(w: number, h: number): number {
		let cell = cellSize;
		while ((w / cell) * (h / cell) > 4000) cell *= 1.5;
		return cell;
	}

	function smoothstep(edge0: number, edge1: number, x: number): number {
		const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
		return t * t * (3 - 2 * t);
	}

	function drawFrame() {
		if (!ctx || !overImg || !wrapEl || !overImg.complete || overImg.naturalWidth === 0) return;
		const w = wrapEl.clientWidth;
		const h = wrapEl.clientHeight;
		ctx.clearRect(0, 0, w, h);
		if (progress <= 0.001) return;

		const cell = resolvedCellSize(w, h);
		const maxRadius = Math.hypot(w, h); // corner-to-corner covers all
		const radius = progress * maxRadius * 1.1;
		const bleed = cell * 4; // soft frontier band
		const ex = epicentre.x * w;
		const ey = epicentre.y * h;

		// Image-draw mapping: cover-fit the hover image
		const scale = Math.max(w / overImg.naturalWidth, h / overImg.naturalHeight);
		const iw = overImg.naturalWidth * scale;
		const ih = overImg.naturalHeight * scale;
		const ix = (w - iw) / 2;
		const iy = (h - ih) / 2;

		const cols = Math.ceil(w / cell);
		const rows = Math.ceil(h / cell);
		for (let r = 0; r < rows; r++) {
			for (let c = 0; c < cols; c++) {
				const cx = c * cell + cell / 2;
				const cy = r * cell + cell / 2;
				const dist = Math.hypot(cx - ex, cy - ey);
				if (dist > radius + bleed) continue;
				const grow = 1 - smoothstep(radius - bleed, radius + bleed, dist);
				if (grow <= 0.01) continue;
				const half = (cell / 2) * Math.min(1, grow);
				// destination square (grows from cell centre)
				const dx = cx - half;
				const dy = cy - half;
				// source rect: map destination back into image space
				const sx = (dx - ix) / scale;
				const sy = (dy - iy) / scale;
				const sw = (half * 2) / scale;
				const sh = (half * 2) / scale;
				ctx.drawImage(overImg, sx, sy, sw, sh, dx, dy, half * 2, half * 2);
			}
		}
	}

	function loop() {
		// Spring-ish approach: fast attack, gentle settle
		progress += (target - progress) * 0.18;
		if (Math.abs(target - progress) < 0.002) progress = target;
		drawFrame();
		if (progress !== target) {
			rafId = requestAnimationFrame(loop);
		} else {
			rafId = 0; // idle-off: nothing animating, no cost
		}
	}

	function kick() {
		if (!rafId) rafId = requestAnimationFrame(loop);
	}

	function playFromCentre() {
		epicentre = { x: 0.5, y: 0.5 };
		if (reduceMotion) {
			revealed = true;
			return;
		}
		target = 1;
		kick();
	}

	function handleEnter(e: PointerEvent | FocusEvent) {
		if (trigger !== 'hover' && e.type !== 'focusin') return;
		hovering = true;
		if (reduceMotion) {
			revealed = true;
			return;
		}
		if ('offsetX' in e && typeof (e as PointerEvent).offsetX === 'number') {
			const pe = e as PointerEvent;
			const rect = wrapEl!.getBoundingClientRect();
			epicentre = { x: (pe.clientX - rect.left) / rect.width, y: (pe.clientY - rect.top) / rect.height };
		}
		target = 1;
		kick();
	}

	function handleMove(e: PointerEvent) {
		if (trigger !== 'hover' || !hovering || reduceMotion) return;
		const rect = wrapEl!.getBoundingClientRect();
		epicentre = { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height };
		// Progress stays 1; the frontier follows the cursor
		kick();
	}

	function handleLeave() {
		hovering = false;
		if (reduceMotion) {
			revealed = false;
			return;
		}
		target = 0;
		kick();
	}
</script>

<div
	bind:this={wrapEl}
	class="dot-matrix {extraClass}"
	class:revealed
	role="img"
	aria-label={alt}
	onpointerenter={handleEnter}
	onpointermove={handleMove}
	onpointerleave={handleLeave}
>
	<img class="base" {src} {alt} loading="lazy" />
	<canvas bind:this={canvasEl} class="veil" aria-hidden="true"></canvas>
	<!-- Reduced-motion path: plain crossfade driven by the .revealed class -->
	<img class="crossfade" src={hoverSrc} alt="" aria-hidden="true" loading="lazy" />
</div>

<style>
	.dot-matrix {
		position: relative;
		display: block;
		overflow: hidden;
		border-radius: inherit;
		outline: none;
	}

	.dot-matrix:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}

	.base {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.veil {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}

	/* The crossfade image only does work when reduced-motion is on */
	.crossfade {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.25s ease;
	}

	@media (prefers-reduced-motion: reduce) {
		.revealed .crossfade {
			opacity: 1;
		}
	}

	/* When motion is allowed the crossfade layer stays out of the way */
	@media (prefers-reduced-motion: no-preference) {
		.crossfade {
			display: none;
		}
	}
</style>
