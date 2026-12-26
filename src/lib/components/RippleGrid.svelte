<!-- RippleGrid sends a wave from the tile you press. Start with <RippleGrid />. -->
<script module lang="ts">
	export type DistanceMode = 'manhattan' | 'chebyshev' | 'euclidean';
	export type GridVariant = 'rect' | 'hex';
	export type Point = { row: number; col: number };
	export type Ripple = { id: number; origin: Point };

	export function gridDistance(a: Point, b: Point, mode: DistanceMode = 'euclidean') {
		const vertical = Math.abs(a.row - b.row);
		const horizontal = Math.abs(a.col - b.col);
		if (mode === 'manhattan') return vertical + horizontal;
		if (mode === 'chebyshev') return Math.max(vertical, horizontal);
		return Math.hypot(vertical, horizontal);
	}

	export function delayForCell(from: Point, to: Point, speed: number, mode?: DistanceMode) {
		return speed > 0 ? gridDistance(from, to, mode) * 1000 / speed : 0;
	}

	export function rippleLifetime(rows: number, cols: number, speed: number, duration: number, mode?: DistanceMode) {
		const opposite = { row: rows - 1, col: cols - 1 };
		return delayForCell({ row: 0, col: 0 }, opposite, speed, mode) + Math.max(0, duration);
	}

	export function clampConcurrent(waves: Ripple[], limit: number) {
		return limit > 0 ? waves.slice(-limit) : [];
	}
</script>

<script lang="ts">
	import { onDestroy } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { prefersReducedMotion } from 'svelte/motion';

	interface Props {
		rows?: number;
		cols?: number;
		cellSize?: number;
		gap?: number;
		colour?: string;
		rippleDuration?: number;
		rippleSpeed?: number;
		maxConcurrent?: number;
		distanceMode?: DistanceMode;
		variant?: GridVariant;
		ariaLabel?: string;
		onRipple?: (point: Point) => void;
		class?: string;
	}

	let {
		rows = 12, cols = 20, cellSize = 24, gap = 2, colour = '#6366f1',
		rippleDuration = 700, rippleSpeed = 12, maxConcurrent = 3,
		distanceMode = 'euclidean', variant = 'rect', class: extraClass = '',
		ariaLabel = 'Ripple grid — press a tile to send a wave', onRipple
	}: Props = $props();

	const indices = (length: number) => Array.from({ length }, (_, i) => i);
	const uid = $props.id();
	const timers = new SvelteSet<ReturnType<typeof setTimeout>>();
	let waves = $state<Ripple[]>([]);
	let nextId = 0;
	let focus = $state({ row: 0, col: 0 });
	const centre = $derived({ row: (rows - 1) / 2, col: (cols - 1) / 2 });

	function pulse(origin: Point) {
		const id = nextId++;
		waves = clampConcurrent([...waves, { id, origin }], maxConcurrent);
		const lifetime = rippleLifetime(rows, cols, rippleSpeed, rippleDuration, distanceMode);
		const timer = setTimeout(() => {
			waves = waves.filter(wave => wave.id !== id);
			timers.delete(timer);
		}, lifetime + 16);
		timers.add(timer);
	}

	onDestroy(() => timers.forEach(timer => clearTimeout(timer)));

	// A preview never moves focus or reports a press.
	export function preview() {
		if (!prefersReducedMotion.current && !nextId) pulse(centre);
	}

	/** The one cell a keyboard user lands on when tabbing in (kept inside the grid if it shrinks). */
	const isFocusCell = (row: number, col: number) =>
		row === Math.min(focus.row, rows - 1) && col === Math.min(focus.col, cols - 1);

	/** Cells near the middle are tinted differently, which gives the grid its soft glow. */
	const tintFor = (row: number, col: number) =>
		23 + 13 * Math.cos(gridDistance(centre, { row, col }, distanceMode) * 1.85) + '%';

	function move(event: KeyboardEvent, { row, col }: Point) {
		switch (event.key) {
			case 'ArrowUp': row = Math.max(0, row - 1); break;
			case 'ArrowDown': row = Math.min(rows - 1, row + 1); break;
			case 'ArrowLeft': col = Math.max(0, col - 1); break;
			case 'ArrowRight': col = Math.min(cols - 1, col + 1); break;
			default: return; // Native buttons already handle Enter and Space.
		}
		event.preventDefault();
		focus = { row, col };
		document.getElementById(`cell-${uid}-${row}-${col}`)?.focus();
	}
</script>

<div class={['ripple-grid', variant, extraClass, { reduced: prefersReducedMotion.current }]}
	role="grid" aria-label={ariaLabel}
	style="--rg-cell: {cellSize}px; --rg-gap: {gap}px; --rg-colour: {colour}; --rg-duration: {rippleDuration}ms;">
	{#each indices(rows) as row (row)}
		<div role="row" class={['tfe-ripple-row', { offset: variant === 'hex' && row % 2 === 1 }]}>
			{#each indices(cols) as col (col)}
				<button type="button" role="gridcell" id="cell-{uid}-{row}-{col}" class="cell"
					aria-label="Cell row {row + 1} column {col + 1}" tabindex={isFocusCell(row, col) ? 0 : -1}
					style:--tint={tintFor(row, col)}
					onclick={() => { focus = { row, col }; pulse({ row, col }); onRipple?.({ row, col }); }}
					onkeydown={event => move(event, { row, col })}>
					{#each waves as wave (wave.id)}
						{#if !prefersReducedMotion.current || (wave.origin.row === row && wave.origin.col === col)}
							<span class="layer" style:animation-delay={delayForCell(wave.origin, { row, col }, rippleSpeed, distanceMode) + 'ms'}></span>
						{/if}
					{/each}
				</button>
			{/each}
		</div>
	{/each}
</div>

<style>
	.ripple-grid {
		display: inline-flex; flex-direction: column; gap: var(--rg-gap); padding: var(--rg-gap);
		background: #091731; border-radius: .5rem; isolation: isolate;
		max-width: 100%; overflow-x: auto; box-sizing: border-box;
	}
	.tfe-ripple-row { display: flex; gap: var(--rg-gap); }
	.offset { margin-left: calc((var(--rg-cell) + var(--rg-gap)) / 2); }
	.cell {
		position: relative; flex-shrink: 0; width: var(--rg-cell); height: var(--rg-cell);
		border: none; padding: 0; margin: 0; border-radius: 4px; overflow: hidden; cursor: pointer;
		background: color-mix(in srgb, var(--rg-colour) var(--tint), #10244a);
	}
	.cell:hover { background: color-mix(in srgb, var(--rg-colour) 70%, #10244a); }
	.cell:focus-visible { outline: 2px solid white; outline-offset: -3px; }
	.layer {
		position: absolute; inset: 0; pointer-events: none; background: var(--rg-colour);
		border-radius: inherit; opacity: 0; mix-blend-mode: screen;
		animation: pulse var(--rg-duration) ease-out;
	}
	@keyframes pulse {
		from { transform: scale(.6); }
		35% { opacity: .9; transform: scale(1.08); }
	}
	.reduced .layer { animation-name: brighten; }
	@keyframes brighten { 50% { opacity: .65; } }
</style>
