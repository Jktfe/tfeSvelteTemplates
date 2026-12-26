<script lang="ts">
	import { asset } from '$app/paths';
	import Kintsugi from '$lib/components/Kintsugi.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/kintsugi')!;

	const thing = (file: string, alt: string, title: string, text: string) => ({ src: asset(`/img/photos/${file}.webp`), alt, title, text });
	const museum = [
		thing('mug', 'A white mug on a black table', 'The mug', 'Nobody saw. Then somebody asked where the mug was.'),
		thing('books', 'Three old books, open on top of each other', 'The books', 'I was told you couldn’t break a book.'),
		thing('scissors', 'Scissors with gold handles', 'The scissors', 'Dropped while opening the glue.'),
		thing('teapot', 'A brown iron teapot', 'The teapot', 'Dropped in 1987, and again at the party for mending it.')
	];
</script>

<svelte:head>
	<title>Kintsugi — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Photos', 'Scroll-driven', 'Zero dependencies']}
	codeExplanation="Each picture is on the page nine times, and CSS cuts a different piece out of each one. Scrolling slides the pieces together. The gold is a drawing on top, whose lines go through the same dots as the cuts, so they always follow the cracks."
>
	{#snippet demo()}
		<div class="museum">
			<h3>The Museum of Things I’ve Dropped</h3>
			<p>Everything here has been mended. Please don’t hand me anything.</p>
			<Kintsugi pictures={museum} />
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>pictures</code></td><td><code>KintsugiPicture[]</code></td><td>required</td><td>Your pictures, in order. Each has <code>src</code> and <code>alt</code>, and may have a <code>title</code> and some <code>text</code>.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.museum {
		padding: clamp(2rem, 6vw, 4rem) clamp(1rem, 5vw, 3rem);
		border: 1px solid #d8cfbd;
		border-radius: var(--r-2);
		background: #fbf7ee;
		color: #10151f;
		text-align: center;
	}
	h3 {
		margin: 0;
		color: inherit;
		font: 400 clamp(1.75rem, 5vw, 3rem) / 1.1 Georgia, 'Times New Roman', serif;
		text-wrap: balance;
	}
	p {
		margin: 0.75rem 0 1rem;
		color: #8a6a1c;
		font: italic 1.05rem/1.5 Georgia, 'Times New Roman', serif;
	}
</style>
