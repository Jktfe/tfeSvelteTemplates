<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import DotMatrixReveal from '$lib/components/DotMatrixReveal.svelte';

	const shell = catalogShellPropsForSlug('/dotmatrixreveal')!;

	const photo = (name: string) => asset(`/img/photos/${name}.webp`);

	const bread = {
		src: photo('food-bread'),
		alt: 'The last of the bread, sliced and left alone for one minute',
		revealSrc: photo('duck'),
		revealAlt: 'A duck, looking the other way'
	};
	const tea = { src: photo('kettle'), alt: 'An old kettle on the stove', revealSrc: photo('food-tea'), revealAlt: 'A cup of tea' };
	const door = { src: photo('key'), alt: 'An old iron key', revealSrc: photo('door'), revealAlt: 'The door it opens' };

	const codeExplanation =
		'The second picture sits on top of the first, behind a CSS mask: a grid of dots, kept inside a circle. One number runs from 0 to 1, and the dots swell and the circle spreads with it.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Zero-deps', 'CSS mask', 'Hover', 'A11y']} {codeExplanation}>
	{#snippet demo()}
		<section class="dmr-section">
			<h4>Who had the last of the bread?</h4>
			<p>Point at it, or tap it. Press it to keep the answer up.</p>
			<div class="dmr-stage dmr-tall">
				<DotMatrixReveal {...bread} />
			</div>
		</section>

		<section class="dmr-section">
			<h4>Big, slow dots</h4>
			<p>As slow as a kettle.</p>
			<div class="dmr-stage" style="--dot-matrix-size: 36px; --dot-matrix-duration: 1400ms">
				<DotMatrixReveal {...tea} />
			</div>
		</section>

		<section class="dmr-section">
			<h4>Tiny, quick dots</h4>
			<p>What does the key open?</p>
			<div class="dmr-stage dmr-tall" style="--dot-matrix-size: 6px; --dot-matrix-duration: 350ms">
				<DotMatrixReveal {...door} />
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
		font: 400 1.25rem/1.3 Georgia, serif;
	}
	.dmr-stage {
		max-width: 40rem;
		border-bottom: 0.375rem solid #a87b2d;
		margin-block-start: 0.5rem;
	}
	/* Tall photographs, so a narrower frame. */
	.dmr-tall {
		max-width: 22rem;
	}
</style>
