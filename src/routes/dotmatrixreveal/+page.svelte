<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import DotMatrixReveal from '$lib/components/DotMatrixReveal.svelte';

	const shell = catalogShellPropsForSlug('/dotmatrixreveal')!;

	let cellSize = $state(14);
	let trigger = $state<'hover' | 'scroll'>('hover');
	let replay = $state(0);

	// Placeholder image pair — gradients keep the demo self-contained (no network).
	// The effect reads best when the two frames differ boldly.
	const a = '/img/ada.jpg';
	const b = '/img/grace.jpg';

	const codeExplanation =
		'DotMatrixReveal keeps both images loaded, then paints the hover image onto a canvas through a per-cell mask: each grid cell grows a square from its centre as the reveal frontier (a radius springing outward from the cursor) sweeps past. Only cells near the frontier are drawn, rAF idles at rest, and a ~4k-cell guard coarsens the grid on huge containers. Keyboard focus plays the centred reveal; prefers-reduced-motion swaps the canvas for a plain crossfade.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Zero-deps', 'Canvas', 'Hover', 'A11y']}
	{codeExplanation}
>
	{#snippet demo()}
		<section class="dmr-section">
			<h4>Playground — sweep the cursor across the frame</h4>
			<div class="dmr-controls">
				<div class="dmr-row" role="group" aria-label="Trigger mode">
					{#each ['hover', 'scroll'] as const as t}
						<button
							class="dmr-chip"
							class:active={trigger === t}
							onclick={() => { trigger = t; replay += 1; }}
						>{t}</button>
					{/each}
				</div>
				<label class="dmr-slider">
					Cell size: <code>{cellSize}px</code>
					<input type="range" min="8" max="32" step="2" bind:value={cellSize} />
				</label>
				<button class="dmr-chip" onclick={() => (replay += 1)}>↺ Replay</button>
			</div>
			{#key replay}
				<div class="dmr-stage">
					<DotMatrixReveal src={a} hoverSrc={b} alt="Portrait reveal — Ada to Grace" {cellSize} {trigger} />
				</div>
			{/key}
			<p class="dmr-hint">Both frames share one alt — the reveal is pure delight, never extra information.</p>
		</section>

		<section class="dmr-section">
			<h4>Variant — coarse cells, scroll trigger</h4>
			<div class="dmr-stage">
				<DotMatrixReveal src={b} hoverSrc={a} alt="Scroll reveal — Grace to Ada" cellSize={28} trigger="scroll" />
			</div>
		</section>
	{/snippet}
</ComponentPageShell>

<style>
	.dmr-section {
		margin-block: 1.5rem;
	}
	.dmr-section h4 {
		margin-block-end: 0.5rem;
	}
	.dmr-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: center;
		margin-block-end: 0.75rem;
	}
	.dmr-row {
		display: flex;
		gap: 0.25rem;
	}
	.dmr-chip {
		padding: 0.3rem 0.8rem;
		border: 1px solid currentColor;
		border-radius: 999px;
		background: transparent;
		cursor: pointer;
		font-size: 0.85rem;
		opacity: 0.75;
	}
	.dmr-chip.active {
		opacity: 1;
		background: color-mix(in srgb, currentColor 12%, transparent);
	}
	.dmr-slider {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.85rem;
	}
	.dmr-stage {
		max-width: 520px;
		border-radius: 12px;
		overflow: hidden;
		aspect-ratio: 4 / 3;
		background: #1118270d;
	}
	.dmr-hint {
		font-size: 0.85rem;
		opacity: 0.7;
		margin-block-start: 0.5rem;
	}
</style>
