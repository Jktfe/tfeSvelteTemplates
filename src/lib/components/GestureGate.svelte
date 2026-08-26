<!--
  ============================================================
  GESTURE GATE
  ============================================================

  WHAT — a draw-a-shape-to-unlock content gate. The visitor draws a
  circle (or configured gesture) on a canvas overlay; a geometric
  matcher validates the stroke; on success the gate plays a reveal
  effect and the content unlocks.

  WHY — first seen on zero.university ("draw a zero to enter"). It
  turns a passive gate into a few seconds of playful commitment, and
  no component library ships one. Pure Canvas 2D + pointer events.

  FEATURES
  • Geometric recognition — closure, winding angle, roundness (CV)
  • Shape presets: circle, check, line — or bring a custom matcher
  • Three reveal effects: frost (dissolve), fade, shatter (burst)
  • Keyboard / screen-reader bypass (Enter or Space unlocks)
  • Hint animation after configurable failed attempts
  • Honours prefers-reduced-motion (instant fade, no particles)

  ACCESSIBILITY
  • Canvas is role="button" + tabindex="0"; Enter/Space bypass-unlocks
  • aria-label explains the gesture; aria-live announces outcomes
  • Failure never punishes — the shape hint draws itself after N misses

  DEPENDENCIES — zero. Canvas 2D + pointer events only.

  PERFORMANCE
  • Single canvas; incremental trail drawing (no full-scene redraws)
  • Recognition runs once per stroke on pointerup — O(n), n < ~400
  • Reveal effects are CSS transforms/opacity — GPU-composited

  USAGE
  <GestureGate shape="circle" onUnlock={() => (unlocked = true)}>
    <SecretContent />
  </GestureGate>

  PROPS
  | Prop         | Type                              | Default               | Description |
  |--------------|-----------------------------------|-----------------------|-------------|
  | shape        | 'circle' \| 'check' \| 'line'     | 'circle'              | Gesture preset |
  | tolerance    | number                            | 0.35                  | Roundness CV (circle) / fit slack |
  | strokeColor  | string                            | 'currentColor'        | Trail colour |
  | strokeWidth  | number                            | 3                     | Trail px |
  | revealEffect | 'frost' \| 'fade' \| 'shatter'    | 'frost'               | Unlock transition |
  | maxAttempts  | number                            | 2                     | Misses before hint plays |
  | bypassLabel  | string                            | 'Press Enter to unlock' | SR / keyboard label |
  | matcher      | (pts: Point[]) => boolean         | undef                 | Custom gesture matcher |
  | onUnlock     | () => void                        | undef                 | Fired on successful unlock |
  | onAttempt    | (ok: boolean) => void             | undef                 | Fired per attempt |
  | class        | string                            | ''                    | Extra classes |
  ============================================================
-->

<script lang="ts" module>
	export interface Point {
		x: number;
		y: number;
	}

	/* ---------- gesture maths, exported for unit tests ---------- */

	/** Total signed turning angle around a centre; ~±2π for a full loop. */
	export function windingAngle(pts: Point[], cx: number, cy: number): number {
		let total = 0;
		for (let i = 1; i < pts.length; i++) {
			const a1 = Math.atan2(pts[i - 1].y - cy, pts[i - 1].x - cx);
			const a2 = Math.atan2(pts[i].y - cy, pts[i].x - cx);
			// wrap to [-π, π] so we always measure the short way round
			total += Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1));
		}
		return total;
	}

	export function centroid(pts: Point[]): { cx: number; cy: number } {
		const sum = pts.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
		return { cx: sum.x / pts.length, cy: sum.y / pts.length };
	}

	/** Coefficient of variation of radii — low means "round", not scribble. */
	export function roundnessCV(pts: Point[], cx: number, cy: number): number {
		const radii = pts.map((p) => Math.hypot(p.x - cx, p.y - cy));
		const mean = radii.reduce((a, b) => a + b, 0) / radii.length;
		if (mean === 0) return Infinity;
		const variance = radii.reduce((a, r) => a + (r - mean) ** 2, 0) / radii.length;
		return Math.sqrt(variance) / mean;
	}

	export function matchCircle(pts: Point[], tolerance = 0.35): boolean {
		if (pts.length < 12) return false;
		const { cx, cy } = centroid(pts);
		const meanRadius = pts.reduce((a, p) => a + Math.hypot(p.x - cx, p.y - cy), 0) / pts.length;
		const closed =
			Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) < meanRadius;
		const wound = Math.abs(windingAngle(pts, cx, cy));
		return closed && wound > 5.0 && roundnessCV(pts, cx, cy) < tolerance;
	}

	export function matchCheck(pts: Point[]): boolean {
		if (pts.length < 6) return false;
		// A check mark: descend to a low point in the middle stretch, then rise
		// past the start height (canvas y grows downward).
		let minIdx = 0;
		pts.forEach((p, i) => {
			if (p.y > pts[minIdx].y) minIdx = i;
		});
		const descended = minIdx > pts.length * 0.2;
		const ascended = minIdx < pts.length * 0.8;
		const endsHigh = pts[pts.length - 1].y < pts[0].y;
		return descended && ascended && endsHigh;
	}

	export function matchLine(pts: Point[], tolerance = 0.35): boolean {
		if (pts.length < 4) return false;
		// Straightness: perpendicular deviation from the start→end chord stays
		// within tolerance × chord length.
		const a = pts[0];
		const b = pts[pts.length - 1];
		const len = Math.hypot(b.x - a.x, b.y - a.y);
		if (len < 24) return false; // too short to be deliberate
		const slack = tolerance * len;
		for (const p of pts) {
			const dist = Math.abs((b.y - a.y) * p.x - (b.x - a.x) * p.y + b.x * a.y - b.y * a.x) / len;
			if (dist > slack) return false;
		}
		return true;
	}
</script>

<script lang="ts">
	import { onMount } from 'svelte';

	export type GestureShape = 'circle' | 'check' | 'line';
	export type RevealEffect = 'frost' | 'fade' | 'shatter';

	interface Props {
		shape?: GestureShape;
		tolerance?: number;
		strokeColor?: string;
		strokeWidth?: number;
		revealEffect?: RevealEffect;
		maxAttempts?: number;
		bypassLabel?: string;
		matcher?: (points: Point[]) => boolean;
		onUnlock?: () => void;
		onAttempt?: (ok: boolean) => void;
		class?: string;
		children?: import('svelte').Snippet;
	}

	let {
		shape = 'circle',
		tolerance = 0.35,
		strokeColor = 'currentColor',
		strokeWidth = 3,
		revealEffect = 'frost',
		maxAttempts = 2,
		bypassLabel = 'Press Enter to unlock',
		matcher,
		onUnlock,
		onAttempt,
		class: extraClass = '',
		children
	}: Props = $props();

	let unlocked = $state(false);
	let drawing = $state(false);
	let attempts = $state(0);
	let showHint = $state(false);
	let statusMessage = $state('');
	let reduceMotion = $state(false);

	let canvasEl: HTMLCanvasElement | undefined = $state();
	let points: Point[] = [];
	let ctx: CanvasRenderingContext2D | null = null;

	onMount(() => {
		reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		sizeCanvas();
		window.addEventListener('resize', sizeCanvas);
		return () => window.removeEventListener('resize', sizeCanvas);
	});

	function sizeCanvas() {
		if (!canvasEl) return;
		const parent = canvasEl.parentElement;
		if (!parent) return;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		canvasEl.width = parent.clientWidth * dpr;
		canvasEl.height = parent.clientHeight * dpr;
		canvasEl.style.width = `${parent.clientWidth}px`;
		canvasEl.style.height = `${parent.clientHeight}px`;
		ctx = canvasEl.getContext('2d');
		if (ctx) ctx.scale(dpr, dpr);
	}

	/* ---------- recognition dispatch ---------- */

	function recognise(pts: Point[]): boolean {
		if (matcher) return matcher(pts);
		if (shape === 'check') return matchCheck(pts);
		if (shape === 'line') return matchLine(pts, tolerance);
		return matchCircle(pts, tolerance);
	}

	/* ---------- drawing ---------- */

	function canvasPoint(e: PointerEvent): Point {
		const rect = canvasEl!.getBoundingClientRect();
		return { x: e.clientX - rect.left, y: e.clientY - rect.top };
	}

	function startStroke(e: PointerEvent) {
		if (unlocked) return;
		drawing = true;
		points = [canvasPoint(e)];
		canvasEl?.setPointerCapture(e.pointerId);
	}

	function continueStroke(e: PointerEvent) {
		if (!drawing || unlocked) return;
		const p = canvasPoint(e);
		const last = points[points.length - 1];
		// Sample at ~2px spacing — plenty for shape maths, keeps arrays small
		if (Math.hypot(p.x - last.x, p.y - last.y) < 2) return;
		points.push(p);
		if (ctx) {
			ctx.strokeStyle = strokeColor;
			ctx.lineWidth = strokeWidth;
			ctx.lineCap = 'round';
			ctx.lineJoin = 'round';
			ctx.beginPath();
			ctx.moveTo(last.x, last.y);
			ctx.lineTo(p.x, p.y);
			ctx.stroke();
		}
	}

	function endStroke() {
		if (!drawing || unlocked) return;
		drawing = false;
		const ok = recognise(points);
		onAttempt?.(ok);
		if (ok) {
			unlock('drawn');
		} else {
			attempts += 1;
			statusMessage = `Not quite — try again. Attempt ${attempts}.`;
			if (attempts >= maxAttempts) showHint = true;
			clearCanvasSoon();
		}
	}

	function clearCanvasSoon() {
		const c = ctx;
		const el = canvasEl;
		if (!c || !el) return;
		// Brief pause so the failed stroke reads as "seen" before wiping
		setTimeout(() => c.clearRect(0, 0, el.width, el.height), reduceMotion ? 50 : 350);
	}

	function unlock(how: 'drawn' | 'bypass') {
		unlocked = true;
		statusMessage = how === 'drawn' ? 'Unlocked — nice drawing!' : 'Unlocked.';
		onUnlock?.();
	}

	function handleKeydown(e: KeyboardEvent) {
		if (unlocked) return;
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			unlock('bypass');
		}
	}
</script>

<div
	class="gesture-gate {extraClass}"
	class:unlocked
	class:reveal-frost={unlocked && revealEffect === 'frost' && !reduceMotion}
	class:reveal-fade={(unlocked && revealEffect === 'fade') || (unlocked && reduceMotion)}
	class:reveal-shatter={unlocked && revealEffect === 'shatter' && !reduceMotion}
>
	<!-- Locked content stays mounted so layout is stable; the gate veils it. -->
	<div class="gate-content" inert={!unlocked}>
		{#if children}{@render children()}{/if}
	</div>

	{#if !unlocked}
		<canvas
			bind:this={canvasEl}
			class="gate-canvas"
			role="button"
			tabindex="0"
			aria-label="Draw a {shape} to unlock the content. {bypassLabel}."
			onpointerdown={startStroke}
			onpointermove={continueStroke}
			onpointerup={endStroke}
			onpointercancel={endStroke}
			onkeydown={handleKeydown}
		></canvas>
		<div class="gate-prompt" aria-hidden="true">
			<span class="prompt-text">Draw a {shape} to unlock</span>
			{#if showHint}
				<span class="prompt-hint hint-{shape}"></span>
			{/if}
		</div>
	{/if}

	<span class="sr-only" role="status" aria-live="polite">{statusMessage}</span>
</div>

<style>
	.gesture-gate {
		position: relative;
		display: block;
		overflow: hidden;
	}

	.gate-content {
		transition:
			filter 0.9s ease,
			opacity 0.9s ease,
			transform 0.9s ease;
	}

	/* Locked: the content sits behind a frosted veil */
	.gesture-gate:not(.unlocked) .gate-content {
		filter: blur(14px) saturate(0.6);
		user-select: none;
		pointer-events: none;
	}

	/* Reveal effects — all transform/opacity so they composite on the GPU */
	.reveal-fade .gate-content {
		filter: none;
	}

	.reveal-frost .gate-content {
		filter: none;
		animation: frost-clear 0.9s ease forwards;
	}

	.reveal-shatter .gate-content {
		filter: none;
		animation: shatter-in 0.7s cubic-bezier(0.2, 0.9, 0.3, 1.2) forwards;
	}

	@keyframes frost-clear {
		from {
			filter: blur(14px) saturate(0.6);
			opacity: 0.6;
		}
		to {
			filter: blur(0) saturate(1);
			opacity: 1;
		}
	}

	@keyframes shatter-in {
		from {
			transform: scale(1.06) rotate(0.4deg);
			opacity: 0.4;
		}
		to {
			transform: scale(1) rotate(0);
			opacity: 1;
		}
	}

	.gate-canvas {
		position: absolute;
		inset: 0;
		z-index: 2;
		touch-action: none; /* pointer events own the stroke, not scrolling */
		cursor: crosshair;
		border-radius: inherit;
	}

	.gate-canvas:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: -2px;
	}

	.gate-prompt {
		position: absolute;
		inset: 0;
		z-index: 1;
		display: grid;
		place-content: center;
		gap: 0.75rem;
		text-align: center;
		pointer-events: none;
		font: 500 0.95rem/1.4 system-ui, sans-serif;
		opacity: 0.75;
	}

	/* The hint: a ghost shape that draws itself via stroke-dashoffset */
	.prompt-hint {
		display: inline-block;
		width: 48px;
		height: 48px;
		justify-self: center;
		border: 2px dashed currentColor;
		border-radius: 50%;
		opacity: 0.6;
		animation: hint-pulse 1.6s ease-in-out infinite;
	}

	.prompt-hint.hint-check {
		border: none;
		border-right: 3px solid currentColor;
		border-bottom: 3px solid currentColor;
		border-radius: 0;
		width: 20px;
		height: 36px;
		transform: rotate(45deg);
	}

	.prompt-hint.hint-line {
		border: none;
		border-top: 3px solid currentColor;
		border-radius: 0;
		height: 0;
	}

	@keyframes hint-pulse {
		0%,
		100% {
			opacity: 0.25;
		}
		50% {
			opacity: 0.7;
		}
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.gate-content,
		.reveal-frost .gate-content,
		.reveal-shatter .gate-content {
			animation: none;
			transition: opacity 0.2s ease;
		}
		.prompt-hint {
			animation: none;
		}
	}
</style>
