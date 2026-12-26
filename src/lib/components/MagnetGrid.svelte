<!--
  MagnetGrid — a crowd of small things that gathers round your pointer, or gets
  out of its way.

  It's decoration, for behind a heading or on a quiet page. Nobody can press, Tab to
  or hear what's in the tiles, so keep links and buttons outside. On a phone, the
  crowd follows a finger while it's down. With less motion, it stands still.

  No dependencies beyond Svelte 5.
  Start with <MagnetGrid repel />
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface MagnetGridProps {
		cols?: number;
		rows?: number;
		/** How far away a tile can be and still notice the pointer, counted in tiles. */
		reach?: number;
		/** Back away from the pointer, instead of gathering round it. */
		repel?: boolean;
		/** What goes in each tile. Without it, you get dots. */
		cell?: Snippet<[row: number, col: number]>;
	}
</script>

<script lang="ts">
	let { cols = 12, rows = 6, reach = 3, repel = false, cell }: MagnetGridProps = $props();

	let grid: HTMLElement;
	/** Where the pointer is, counted in tiles from the top left corner. Nothing, if it's nowhere near. */
	let pointer = $state.raw<{ x: number; y: number }>();

	function look(event: PointerEvent) {
		const box = grid.getBoundingClientRect();
		const x = ((event.clientX - box.left) / box.width) * cols;
		const y = ((event.clientY - box.top) / box.height) * rows;
		const near = x > -reach && x < cols + reach && y > -reach && y < rows + reach;
		pointer = near ? { x, y } : undefined;
	}

	/** A pointer that goes out of one thing and into nothing has left the window, or was a finger that lifted or began to scroll. */
	function leave(event: PointerEvent) {
		if (!event.relatedTarget) pointer = undefined;
	}

	/** How far a tile leans. Tiles out of reach get no style at all, so a big crowd stays quick. */
	function lean(row: number, col: number) {
		if (!pointer) return;
		const x = col + 0.5 - pointer.x;
		const y = row + 0.5 - pointer.y;
		const distance = Math.hypot(x, y);
		if (distance >= reach) return;

		const nearness = (1 - distance / reach) ** 2; // 1 at the pointer, fading to 0 at the edge of its reach.
		const move = repel
			? (nearness * reach) / 3 / Math.max(0.5, distance) // The max stops a tile jumping sides when the pointer crosses its middle.
			: nearness * -0.67; // Closes up to two thirds of the gap, so no tile ever passes the pointer.
		return `${x * move * 100}% ${y * move * 100}%`;
	}
</script>

<!-- The whole window, so the crowd still notices you when there's a heading lying over it.
     "capture" means we hear first, even if something on top keeps the pointer to itself. -->
<svelte:window onpointerdowncapture={look} onpointermovecapture={look} onpointeroutcapture={leave} />

<div bind:this={grid} inert class="grid" style:--cols={cols}>
	{#each { length: rows }, row}
		{#each { length: cols }, col}
			<div class="tile" style:--lean={lean(row, col)}>
				{#if cell}{@render cell(row, col)}{:else}<span class="dot"></span>{/if}
			</div>
		{/each}
	{/each}
</div>

<style>
	.grid {
		container-type: inline-size;
		display: grid;
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
		width: 100%;
		height: fit-content; /* In a taller space, the rows mustn't spread out. */
		overflow: hidden; /* A tile that's pushed over the edge mustn't make the page wider. */
		direction: ltr; /* We count from the left, whichever way the page reads. */
	}

	.tile {
		display: grid;
		place-items: center;
		aspect-ratio: 1;
		min-width: 0;
		min-height: 0;
		font-size: calc(60cqw / var(--cols)); /* An emoji fills a bit over half its tile. */
		line-height: 1;
	}

	/* A border, because high contrast mode takes backgrounds away. */
	.dot {
		border: 0.12em solid;
		border-radius: 50%;
	}

	@media (prefers-reduced-motion: no-preference) {
		.tile {
			translate: var(--lean, 0 0);
			transition: translate 0.2s ease-out;
		}
	}
</style>
