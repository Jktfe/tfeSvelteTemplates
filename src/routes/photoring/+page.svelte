<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import PhotoRing from '$lib/components/PhotoRing.svelte';

	const shell = catalogShellPropsForSlug('/photoring')!;

	const places = [
		{ src: '/img/cardstack/mountain-vista.webp', alt: 'Mountains, mostly uphill' },
		{ src: '/img/cardstack/ocean-waves.webp', alt: 'The sea, still wet' },
		{ src: '/img/cardstack/forest-path.webp', alt: 'A forest with a way out' },
		{ src: '/img/cardstack/desert-dunes.webp', alt: 'A very large beach' },
		{ src: '/img/cardstack/city-lights.webp', alt: 'A city that forgot to go to bed' },
		{ src: '/img/cardstack/northern-lights.webp', alt: 'The sky, showing off' }
	];

	const suspects = [
		{ src: '/img/photos/food-pie.webp', alt: 'A pie was left to cool.' },
		{ src: '/img/photos/clock.webp', alt: 'This was just after ten.' },
		{ src: '/img/photos/cat.webp', alt: 'The cat saw nothing.' },
		{ src: '/img/photos/dog.webp', alt: 'The dog looked far too pleased.' },
		{ src: '/img/photos/duck.webp', alt: 'The duck had an opinion.' },
		{ src: '/img/photos/tortoise.webp', alt: 'The tortoise could not have got there.' },
		{ src: '/img/photos/goose.webp', alt: 'The goose would not answer questions.' }
	];

	const codeExplanation =
		"Every picture starts in the same place. CSS turns each one to face its own way, then moves it out from the middle, and together they make a ring. To spin it, CSS turns the whole ring at once. The script only counts how many pictures you've gone past, and follows your finger while you drag.";
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS 3D', 'Pictures', 'Carousel']} {codeExplanation}>
	{#snippet demo()}
		<div class="prd">
			<section>
				<h3>Six places to be</h3>
				<PhotoRing photos={places} label="Six places" />
			</section>
			<section>
				<h3>Who ate the pie?</h3>
				<PhotoRing photos={suspects} label="A mystery in seven pictures" ratio="3 / 4" />
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>photos</code></td>
					<td><code>Photo[]</code></td>
					<td><code>—</code></td>
					<td>The pictures, as <code>{'{ src, alt }'}</code>. Six to twelve look best.</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>'Photos'</code></td>
					<td>What the pictures are of, for screen readers.</td>
				</tr>
				<tr>
					<td><code>ratio</code></td>
					<td><code>string</code></td>
					<td><code>'4 / 3'</code></td>
					<td>The shape of every picture: its width, then its height.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.prd {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
	}

	section {
		min-width: 0;
	}

	h3 {
		margin: 0;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
	}
</style>
