<script lang="ts">
	import { asset } from '$app/paths';
	import DragGallery from '$lib/components/DragGallery.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/draggallery')!;

	const frame = (name: string, alt: string, text: string) => ({ src: asset(`/img/photos/${name}.webp`), alt, text });

	const photos = [
		frame('cottage', 'A thatched stone cottage', 'The cottage. We had booked the shed behind it.'),
		frame('door', 'An old blue door in a pink wall', 'The shed. Locked.'),
		frame('key', 'A big black iron key', 'The key. It was in my pocket. I found it on the way home.'),
		frame('umbrella', 'A blue umbrella against a cloudy sky', 'The weather, from underneath.'),
		frame('boots', 'Shelves of muddy rubber boots', 'Everybody else had been here before.'),
		frame('kettle', 'A steel kettle on a wooden table', 'The kettle. Forty minutes a cup.'),
		frame('food-pie', 'A slice of apple pie on a plate', 'The pie. There were eight slices when I went to get my camera.'),
		frame('clock', 'An alarm clock with two bells', 'Time to go home. It had been ten past ten since Tuesday.')
	];

	const codeExplanation =
		'The film is a row that scrolls, and the browser stops it on each frame. The photos are ordinary ones. Two coloured sheets lie on top: a white one that turns every colour into its opposite, and an orange one. Both have a round hole in the middle, and that’s the magnifying glass.';
</script>

<svelte:head>
	<title>DragGallery — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Scroll snap', 'Drag', 'Pictures']} {codeExplanation}>
	{#snippet demo()}
		<div class="table">
			<h3>Found in the loft</h3>
			<p>One film. Eight frames. My father says it was “a lovely week”.</p>
			<DragGallery {photos} label="Holiday negatives" />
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
					<td><code>&#123; src: string; alt: string; text?: string &#125;[]</code></td>
					<td>Needed</td>
					<td>Ordinary photos, what’s in each one, and any words to go under the large print.</td>
				</tr>
				<tr>
					<td><code>index</code></td>
					<td><code>number</code></td>
					<td><code>0</code></td>
					<td>Which frame is under the glass, counting from 0. Use <code>bind:index</code> to read it, or to move the film yourself.</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>'Photos'</code></td>
					<td>What the photos are of, for screen readers.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	/* A light box, so it's bright in both themes. */
	.table {
		padding: 2.5rem 0 2rem;
		border-radius: 0.5rem;
		background: radial-gradient(circle at 50% 60%, #fff, #e9e7df);
		color: #10151f;
		font-family: Georgia, serif;
		text-align: center;
	}
	h3 {
		margin: 0 1rem 0.5rem;
		font-size: clamp(2.2rem, 7vw, 3.5rem);
		font-weight: 400;
		line-height: 1.1;
	}
	p {
		margin: 0 1rem 1.75rem;
		color: #57504a;
		font-style: italic;
	}
</style>
