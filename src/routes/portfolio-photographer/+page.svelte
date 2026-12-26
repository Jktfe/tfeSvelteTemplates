<script lang="ts">
	import { asset } from '$app/paths';
	import PortfolioPhotographer from '$lib/components/PortfolioPhotographer.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/portfolio-photographer')!;

	const photo = (file: string, alt: string, shape?: string) => ({ src: asset(`/img/cardstack/${file}.webp`), alt, shape });
	const photos = [
		photo('mountain-vista', 'Mountains above the clouds at sunrise', '3 / 2'),
		photo('forest-path', 'A path through tall trees', '4 / 5'),
		photo('ocean-waves', 'A wave breaking on a beach, from above', '1 / 1'),
		photo('desert-dunes', 'Red rock towers in a desert', '16 / 9'),
		photo('city-lights', 'Skyscrapers across the water at dusk', '4 / 5'),
		photo('northern-lights', 'Green and purple lights in the night sky', '3 / 2')
	];
</script>

<svelte:head>
	<title>PortfolioPhotographer — TFE / Svelte Templates</title>
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Photos', 'Drag', 'CSS blending']}
	codeExplanation="Marquee moves the photos. Two sheets of glass lie on top: one takes the colour out, and one makes them darker. A CSS mask cuts a round hole in both, so the colour only shows through the lens."
>
	{#snippet demo()}
		<div class="page">
			<PortfolioPhotographer {photos}>
				<h3>Everybody’s just out of shot</h3>
				<p>Six holidays, one photographer, and a family who would like to be in one.</p>
			</PortfolioPhotographer>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>photos</code></td><td><code>PortfolioPhoto[]</code></td><td>required</td><td>Your photos, each with <code>src</code> and <code>alt</code>. Add a <code>shape</code>, such as <code>'4 / 5'</code>, to crop one.</td></tr>
				<tr><td><code>children</code></td><td><code>Snippet</code></td><td>—</td><td>The words underneath: a heading, and a line or two.</td></tr>
				<tr><td><code>duration</code></td><td><code>number</code></td><td><code>60</code></td><td>Seconds for all the photos to go past.</td></tr>
				<tr><td><code>label</code></td><td><code>string</code></td><td><code>'Photos'</code></td><td>What screen readers call the row.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.page {
		overflow: hidden;
		border-radius: var(--r-2);
	}
</style>
