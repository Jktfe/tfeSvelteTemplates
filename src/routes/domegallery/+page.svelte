<script lang="ts">
	import DomeGallery from '$lib/components/DomeGallery.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/domegallery')!;

	const snap = (name: string, alt: string) => ({ src: `/img/domegallery/${name}.webp`, alt });

	// Neighbours on this list are neighbours on the globe, so it mixes up the colours.
	const photos = [
		snap('peak', 'The mountain'),
		snap('wave', 'The sea, from a very tall ladder'),
		snap('trunks', 'Some trees'),
		snap('desert', 'The desert. It was warm'),
		snap('stars', 'Space, or a dirty lens'),
		snap('tower', 'A building I was told to look up at'),
		snap('green', 'Someone left the sky on'),
		snap('two-rocks', 'Two rocks, not speaking'),
		snap('leaves', 'More trees'),
		snap('gull', 'A seagull, far away'),
		snap('sunset', 'A sunset. It was better in real life'),
		snap('moon', 'The moon. I was aiming for the building'),
		snap('far-rock', 'A rock'),
		snap('clouds', 'Clouds, from the wrong side'),
		snap('path', 'The path, which I then left'),
		snap('foam', 'The wave that got my sandwich'),
		snap('skyscrapers', 'Four thousand offices, and nobody waved'),
		snap('bush', 'The only shade for nine miles'),
		snap('aurora', 'The northern lights, and my cold hands'),
		snap('forest', 'Trees again. I was lost by now'),
		snap('rock', 'A bigger rock'),
		snap('mountain', 'The mountain, after I walked all the way back for my hat'),
		snap('sand', 'Sand. I must have sat on the button'),
		snap('city', 'Home. The milk had gone off')
	];

	const codeExplanation =
		'Every picture starts in the same place. CSS turns each one to face its own way, then pushes it outwards, and together they make a globe. Dragging only changes two numbers: how far round the globe has turned, and how far it has tipped. When you let go, a CSS transition carries it on. The large picture is the browser’s own dialog.';
</script>

<svelte:head>
	<title>DomeGallery — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS 3D', 'Drag', 'Pictures']} {codeExplanation}>
	{#snippet demo()}
		<div class="phone">
			<h3>Every photo on my phone</h3>
			<DomeGallery {photos} label="Every photo on my phone" />
			<p>Drag it any way you like, and press a photo to find out why I kept it.</p>
			<p class="touch">With a finger, start sideways. Up and down still scroll the page.</p>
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
					<td><code>&#123; src: string; alt: string &#125;[]</code></td>
					<td>Needed</td>
					<td>The pictures, and what's in each one. They repeat until the globe is covered.</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>'Photos'</code></td>
					<td>What the pictures are of, for screen readers.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.phone {
		padding: 2rem 1rem;
		border-radius: 1rem;
		background: radial-gradient(circle at 50% 45%, #2a2622, #0c0a09 70%);
		color: #f5f1e8;
		text-align: center;
	}
	h3 {
		margin: 0 0 1.5rem;
		font-family: Georgia, serif;
		font-size: clamp(1.75rem, 6vw, 2.5rem);
		font-weight: 400;
		line-height: 1.15;
		text-wrap: balance;
	}
	p {
		margin: 1.5rem 0 0;
	}
	.touch {
		display: none;
		margin-top: 0.25rem;
	}
	@media (pointer: coarse) {
		.touch {
			display: block;
		}
	}
</style>
