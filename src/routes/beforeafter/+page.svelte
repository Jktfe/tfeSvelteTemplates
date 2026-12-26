<script lang="ts">
	import { asset } from '$app/paths';
	import BeforeAfter from '$lib/components/BeforeAfter.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/beforeafter')!;

	/** How much of the advert you can see, from 0 to 100. */
	let advert = $state(50);

	const review = $derived.by(() => {
		if (advert > 90) return '“Golden evening light. Sleeps four.”';
		if (advert > 60) return '“Is that a cloud?”';
		if (advert > 35) return '“It was golden in the brochure.”';
		if (advert > 10) return '“The hedges are enjoying it.”';
		return '“Lovely roof. Very wet. Two stars.”';
	});

	const codeExplanation =
		'The two pictures sit on top of each other, and CSS cuts the top one off at the line. An invisible slider covers them both, so the browser looks after dragging, tapping, the keyboard and screen readers. The line just follows the slider.';
</script>

<svelte:head>
	<title>BeforeAfter — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Pictures', 'Comparison', 'Slider']} {codeExplanation}>
	{#snippet demo()}
		<div class="demo">
			<section>
				<h3>Our holiday cottage</h3>
				<BeforeAfter
					before={asset('/img/photos/cottage.webp')}
					after={asset('/img/photos/cottage-arrival.webp')}
					beforeLabel="The advert"
					afterLabel="On arrival"
					beforeAlt="A thatched stone cottage behind clipped hedges, in warm golden light"
					afterAlt="The same cottage under a grey sky, in pouring rain"
					bind:position={advert}
				/>
				<p class="review">{review}</p>
			</section>

			<div class="pair">
				<section>
					<h3>Monday, 8 a.m.</h3>
					<BeforeAfter
						before={asset('/img/photos/kitchen-grey.webp')}
						after={asset('/img/photos/kitchen-coffee.webp')}
						beforeLabel="No coffee"
						afterLabel="Coffee"
						beforeAlt="A small kitchen, dim and completely grey"
						afterAlt="The same kitchen, bright and warm, with orange pans and a checked tablecloth"
					/>
				</section>
				<section>
					<h3>“I can see fine”</h3>
					<BeforeAfter
						before={asset('/img/photos/books-blurred.webp')}
						after={asset('/img/photos/books.webp')}
						beforeLabel="Glasses off"
						afterLabel="Glasses on"
						beforeAlt="Some blurry, pale shapes on black"
						afterAlt="Three old books lying open, with every word sharp"
					/>
				</section>
			</div>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>before</code></td><td><code>string</code></td><td>Needed</td><td>The picture on the left.</td></tr>
				<tr><td><code>after</code></td><td><code>string</code></td><td>Needed</td><td>The picture on the right.</td></tr>
				<tr><td><code>beforeAlt</code></td><td><code>string</code></td><td>Needed</td><td>What's in the left picture, for people who can't see it.</td></tr>
				<tr><td><code>afterAlt</code></td><td><code>string</code></td><td>Needed</td><td>What's in the right picture, for people who can't see it.</td></tr>
				<tr><td><code>beforeLabel</code></td><td><code>string</code></td><td><code>'Before'</code></td><td>The words in the left corner.</td></tr>
				<tr><td><code>afterLabel</code></td><td><code>string</code></td><td><code>'After'</code></td><td>The words in the right corner.</td></tr>
				<tr><td><code>position</code></td><td><code>number</code></td><td><code>50</code></td><td>Where the line is, from 0 (far left) to 100 (far right). You can bind to it.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.demo {
		display: grid;
		gap: 2rem;
	}
	.pair {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
		gap: 2rem 1.5rem;
	}
	section {
		min-width: 0;
	}
	h3 {
		margin: 0 0 0.75rem;
		font: 700 1.5rem/1.25 Georgia, serif;
	}
	/* A gold shelf under each picture. */
	.demo :global(.before-after) {
		border-bottom: 0.375rem solid #a87b2d;
	}
	.review {
		min-height: 3em;
		margin: 1rem 0 0;
		font: italic 1.25rem/1.4 Georgia, serif;
		text-align: center;
	}
</style>
