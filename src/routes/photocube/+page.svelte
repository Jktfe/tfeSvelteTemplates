<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import PhotoCube from '$lib/components/PhotoCube.svelte';

	const shell = catalogShellPropsForSlug('/photocube')!;

	const holiday = [
		{ src: '/img/cardstack/ocean-waves.webp', alt: 'Day 1. Found the sea.' },
		{ src: '/img/cardstack/desert-dunes.webp', alt: 'Day 2. Lost the sea.' },
		{ src: '/img/cardstack/forest-path.webp', alt: 'Day 3. Asked a tree for directions.' },
		{ src: '/img/cardstack/mountain-vista.webp', alt: 'Day 4. The tree was wrong.' },
		{ src: '/img/cardstack/northern-lights.webp', alt: 'Day 5. Someone left the sky on.' },
		{ src: '/img/cardstack/city-lights.webp', alt: 'Day 6. Home. Forgot the milk.' }
	];

	const things = [
		{ src: '/img/photos/teapot.webp', alt: 'A teapot' },
		{ src: '/img/photos/umbrella.webp', alt: 'An umbrella' },
		{ src: '/img/photos/sheep.webp', alt: 'A sheep' }
	];

	const codeExplanation =
		'Six pictures start in the same place. CSS turns each one to face its own way, then moves it out by half the width of the cube, and the edges meet. The script keeps two numbers: how far the cube is tipped, and how far it is turned. CSS does the rest.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS 3D', 'Pictures', 'Drag']} {codeExplanation}>
	{#snippet demo()}
		<div class="pcd">
			<section>
				<h3>A holiday in six sides</h3>
				<PhotoCube photos={holiday} label="A holiday in six pictures" />
			</section>
			<section>
				<h3>Three things, shown twice</h3>
				<PhotoCube photos={things} label="Three things" />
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
					<td>
						Six pictures, as <code>{'{ src, alt }'}</code>: the front, right, back, left, top and bottom. With fewer, they
						repeat.
					</td>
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
	.pcd {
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
