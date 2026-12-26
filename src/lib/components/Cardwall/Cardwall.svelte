<script lang="ts">
	// ============================================================
	// Cardwall — full-bleed perspective billboard wall.
	//
	// Each row is a marquee track of CardwallTiles drifting at a
	// row-specific speed and direction. The whole wall sits in a
	// CSS `perspective` container so the upper rows tilt forward
	// and the lower rows tilt back, giving the illusion of depth.
	//
	// rAF drives the row offsets. Pure helpers in `./types.ts`
	// keep the maths testable without a DOM.
	// ============================================================

	import { onMount } from 'svelte';
	import CardwallTile from './CardwallTile.svelte';
	import {
		buildRows,
		isReducedMotion,
		perspectiveTransform,
		rowOffset,
		type CardwallDensity,
		type CardwallTilePalette
	} from './types';

	interface Props {
		density?: CardwallDensity;
		tilesPerRow?: number;
		tileWidth?: number;
		tileGap?: number;
		class?: string;
	}

	let {
		density = 'default',
		tilesPerRow = 8,
		tileWidth = 220,
		tileGap = 16,
		class: className = ''
	}: Props = $props();

	const rows = $derived(buildRows(density, tilesPerRow));
	const totalRows = $derived(rows.length);
	const period = $derived((tileWidth + tileGap) * tilesPerRow);

	let trackEls: (HTMLElement | null)[] = $state([]);
	let pinned = $state<CardwallTilePalette | null>(null);
	let moving = $state(false);
	let paused = $state(false);
	let seconds = 0; // How long the wall has been moving, so that it carries on from where it stopped.

	function moveRows() {
		for (let r = 0; r < rows.length; r++) {
			const row = rows[r];
			const el = trackEls[r];
			if (!el) continue;
			const offset = rowOffset(seconds, period, row.speed, row.dir);
			el.style.transform = `translate3d(${(-offset).toFixed(2)}px, 0, 0)`;
		}
	}

	onMount(() => {
		moving = !isReducedMotion();
	});

	$effect(() => {
		if (!moving || paused) return;
		let last = performance.now();
		let frame = requestAnimationFrame(tick);
		function tick(now: number) {
			seconds += Math.max(0, now - last) / 1000;
			last = now;
			moveRows();
			frame = requestAnimationFrame(tick);
		}
		return () => cancelAnimationFrame(frame);
	});

	function onPin(p: CardwallTilePalette) {
		// Toggle: clicking a pinned tile unpins; clicking a different one swaps.
		pinned = pinned && pinned.label === p.label && pinned.from === p.from ? null : p;
	}

	function isPinned(p: CardwallTilePalette): boolean {
		return !!pinned && pinned.label === p.label && pinned.from === p.from;
	}
</script>

<section
	class="cw-wall {className}"
	style="
		--cw-tile-w: {tileWidth}px;
		--cw-tile-h: min({Math.round(tileWidth * 0.62)}px, {Math.floor((456 - (totalRows - 1) * 18) / totalRows)}px);
		--cw-tile-gap: {tileGap}px;
	"
	aria-label="Decorative billboard wall"
>
	<div class="cw-perspective">
		<div class="cw-stack">
			{#each rows as row, r (row.idx)}
				<div
					class="cw-row"
					style="transform: {perspectiveTransform(r, totalRows)};"
				>
					<div
						class="cw-track"
						bind:this={trackEls[r]}
						data-row={r}
						data-dir={row.dir}
					>
						<!-- two copies for seamless wrap -->
						{#each [0, 1] as copy (copy)}
							<div class="cw-track-copy" aria-hidden={copy === 1}>
								{#each row.tiles as tile, i (i)}
									<CardwallTile
										palette={tile}
										pinned={isPinned(tile)}
										focusable={copy === 0}
										onpin={onPin}
									/>
								{/each}
							</div>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	</div>

	<button class="cw-pause" type="button" aria-label="Pause" aria-pressed={paused} onclick={() => (paused = !paused)}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d={paused ? 'M7 4l13 8-13 8z' : 'M6 4h4v16H6zM14 4h4v16h-4z'} /></svg>
	</button>

	{#if pinned}
		<div class="cw-pin-readout" aria-live="polite">
			Pinned: <strong>{pinned.label}</strong>
		</div>
	{/if}
</section>

<style>
	.cw-wall {
		position: relative;
		display: block;
		width: 100%;
		min-height: 480px;
		background: radial-gradient(ellipse at top, #1f2236 0%, #07080f 70%);
		overflow: hidden;
		isolation: isolate;
	}

	.cw-perspective {
		position: absolute;
		inset: 0;
		perspective: 1400px;
		perspective-origin: 50% 45%;
	}

	.cw-stack {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 18px;
		transform-style: preserve-3d;
	}

	.cw-row {
		position: relative;
		width: 100%;
		overflow: hidden;
		transform-origin: 50% 50%;
		will-change: transform;
		mask-image: linear-gradient(
			to right,
			transparent 0%,
			#000 8%,
			#000 92%,
			transparent 100%
		);
		-webkit-mask-image: linear-gradient(
			to right,
			transparent 0%,
			#000 8%,
			#000 92%,
			transparent 100%
		);
	}

	.cw-track {
		display: flex;
		gap: var(--cw-tile-gap);
		will-change: transform;
		transform: translate3d(0, 0, 0);
	}

	.cw-track-copy {
		display: flex;
		gap: var(--cw-tile-gap);
		flex: 0 0 auto;
		padding-right: var(--cw-tile-gap);
	}

	.cw-pin-readout {
		position: absolute;
		bottom: 16px;
		left: 50%;
		transform: translateX(-50%);
		padding: 8px 16px;
		background: rgba(15, 17, 28, 0.78);
		color: #f8fafc;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 999px;
		font-family: ui-sans-serif, system-ui, sans-serif;
		font-size: 0.85rem;
		letter-spacing: 0.05em;
		backdrop-filter: blur(8px);
		pointer-events: none;
		z-index: 10;
	}

	.cw-pause {
		position: absolute;
		right: 0.5rem;
		bottom: 0.5rem;
		z-index: 10;
		display: grid;
		place-items: center;
		width: 44px; /* Big enough for a thumb. */
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: rgba(15, 17, 28, 0.78); /* Dark, with a pale picture, so it shows up on anything. */
		color: #f8fafc;
		cursor: pointer;
	}
	.cw-pause svg {
		width: 1.125rem;
		fill: currentColor;
	}
	.cw-pause:focus-visible {
		outline: 3px solid currentColor;
		outline-offset: -3px;
	}

	@media (prefers-reduced-motion: reduce) {
		.cw-pause {
			display: none;
		}
		.cw-track {
			transform: translate3d(0, 0, 0) !important;
		}
	}
</style>
