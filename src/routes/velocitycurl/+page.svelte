<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import VelocityCurl from '$lib/components/VelocityCurl.svelte';

	const shell = catalogShellPropsForSlug('/velocitycurl')!;

	let amount = $state(2);
	let mode = $state<'skew' | 'rotateX'>('skew');

	const codeExplanation =
		'VelocityCurl attaches one passive scroll listener and, while scrolling, runs a single rAF loop: velocity = |ΔscrollY|/Δt with Δt clamped (1/240s..0.1s) so background-tab wakeups cannot spike. The signal is smoothed asymmetrically — 25ms attack so a fling registers instantly, 175ms release so the settle breathes — and written to a single CSS custom property that drives a GPU-composited skewY (or rotateX) transform. At rest the loop cancels itself; with prefers-reduced-motion the listener is never even attached.';

	const rows = Array.from({ length: 24 }, (_, i) => i + 1);
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Zero-deps', 'Scroll', 'Motion', 'A11y']}
	{codeExplanation}
>
	{#snippet demo()}
		<section class="vc-section">
			<h4>Playground — fling this page (or the list) and watch the stack bend</h4>
			<div class="vc-controls">
				<div class="vc-row" role="group" aria-label="Bend mode">
					{#each ['skew', 'rotateX'] as const as m}
						<button class="vc-chip" class:active={mode === m} onclick={() => (mode = m)}>{m}</button>
					{/each}
				</div>
				<label class="vc-slider">
					Amount: <code>{amount.toFixed(1)}°</code>
					<input type="range" min="0" max="6" step="0.5" bind:value={amount} />
				</label>
			</div>
		</section>

		<VelocityCurl {amount} {mode}>
			<div class="vc-feed">
				{#each rows as n}
					<div class="vc-card">
						<strong>Card {n}</strong>
						<p>Fling the page — this whole feed bends with your scroll velocity, then exhales back to straight.</p>
					</div>
				{/each}
			</div>
		</VelocityCurl>

		<p class="vc-hint">Reduced-motion users: the sampler never attaches — this stack stays perfectly still for you (that’s the point).</p>
	{/snippet}
</ComponentPageShell>

<style>
	.vc-section {
		margin-block-end: 1rem;
	}
	.vc-section h4 {
		margin-block-end: 0.5rem;
	}
	.vc-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: center;
	}
	.vc-row {
		display: flex;
		gap: 0.25rem;
	}
	.vc-chip {
		padding: 0.3rem 0.8rem;
		border: 1px solid currentColor;
		border-radius: 999px;
		background: transparent;
		cursor: pointer;
		font-size: 0.85rem;
		opacity: 0.75;
	}
	.vc-chip.active {
		opacity: 1;
		background: color-mix(in srgb, currentColor 12%, transparent);
	}
	.vc-slider {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.85rem;
	}
	.vc-feed {
		display: grid;
		gap: 0.75rem;
		max-width: 560px;
	}
	.vc-card {
		border: 1px solid color-mix(in srgb, currentColor 18%, transparent);
		border-radius: 10px;
		padding: 1rem 1.25rem;
		background: color-mix(in srgb, currentColor 3%, transparent);
	}
	.vc-card p {
		margin: 0.25rem 0 0;
		font-size: 0.9rem;
		opacity: 0.8;
	}
	.vc-hint {
		margin-block-start: 1rem;
		font-size: 0.85rem;
		opacity: 0.7;
	}
</style>
