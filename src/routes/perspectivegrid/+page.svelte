<script lang="ts">
	import PauseButton from '../PauseButton.svelte';
	import PerspectiveGrid from '$lib/components/PerspectiveGrid.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/perspectivegrid')!;

	const codeExplanation =
		'One very large square of two gradients, tilted back with rotateX. It slides by exactly one square and starts again, so it seems to roll for ever.';

	let paused = $state(false);
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS 3D', 'Backdrop', 'Zero-deps']} {codeExplanation}>
	{#snippet demo()}
		<PauseButton bind:paused />
		<div class="pgd-stack">
			<section>
				<h4>Waiting for the number 7</h4>
				<div class="pgd-night" data-theme="dark">
					<PerspectiveGrid {paused}>
						<div class="pgd-stop">
							<p class="pgd-sign"><strong>No. 7</strong> due in <strong>2 mins</strong></p>
							<svg class="pgd-bus" viewBox="0 0 48 34" role="img" aria-label="Your bus, on the horizon">
								<rect x="2" y="2" width="44" height="26" rx="4" fill="#10151f" />
								<path class="lit" d="M7 7h9v8H7zM19.5 7h9v8h-9zM32 7h9v8h-9z" />
								<path d="M2 20h44" />
								<circle cx="12" cy="28" r="4" fill="#10151f" />
								<circle cx="36" cy="28" r="4" fill="#10151f" />
							</svg>
						</div>
					</PerspectiveGrid>
				</div>
			</section>

			<section>
				<h4>Plain, in the page’s own colours</h4>
				<div class="pgd-plain">
					<PerspectiveGrid {paused}>
						<div class="pgd-headline">
							<h3>Somewhere behind it</h3>
							<p>A headline, a floor, and nothing to press.</p>
						</div>
					</PerspectiveGrid>
				</div>
			</section>

			<section>
				<h4>Small squares, taking their time</h4>
				<div class="pgd-plain pgd-slow">
					<PerspectiveGrid {paused}>
						<div class="pgd-headline">
							<h3>No hurry</h3>
						</div>
					</PerspectiveGrid>
				</div>
			</section>
		</div>
	{/snippet}
</ComponentPageShell>

<style>
	.pgd-stack {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.5rem;
	}
	h4 {
		text-wrap: balance;
		margin-block: 0 0.5rem;
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
	}
	.pgd-night,
	.pgd-plain {
		overflow: clip;
		border: 1px solid var(--border);
		border-radius: 12px;
	}
	.pgd-night {
		--tfe-floor-line: #d9b45b;
		background: linear-gradient(#10151f, #2b3654 50%, #10151f 50%);
		color: #f4f1ea;
	}
	.pgd-stop {
		position: relative;
		height: 22rem;
	}
	.pgd-sign {
		width: max-content;
		max-width: calc(100% - 2rem);
		margin: 0 auto;
		position: relative;
		top: 3rem;
		padding: 0.6rem 1rem;
		border: 1px solid #d9b45b;
		border-radius: 4px;
		background: #10151f;
		color: #d9b45b;
		text-align: center;
		font-family: ui-monospace, monospace;
	}
	/* Just where the lines give out, and no nearer. */
	.pgd-bus {
		position: absolute;
		left: calc(50% - 1.5rem);
		top: calc(50% + 2.5rem);
		width: 3rem;
		stroke: #f4f1ea;
		stroke-width: 1.2;
	}
	/* Somebody's on it. */
	.lit {
		fill: #d9b45b;
		stroke: none;
	}
	.pgd-headline {
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 0.5rem;
		min-height: 18rem;
		padding: 1rem;
		text-align: center;
	}
	.pgd-headline h3,
	.pgd-headline p {
		margin: 0;
	}
	.pgd-headline h3 {
		font: 400 clamp(1.75rem, 6vw, 2.5rem) / 1.15 Georgia, serif;
		text-transform: none;
	}
	.pgd-slow {
		--tfe-floor-size: 36px;
		--tfe-floor-duration: 4s;
		--tfe-floor-line: #a87b2d;
	}
</style>
