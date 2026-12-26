<script lang="ts">
	import BentoGrid from '$lib/components/BentoGrid.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import type { BentoItem } from '$lib/components/BentoGrid.svelte';

	const shell = catalogShellPropsForSlug('/bentogrid')!;

	const holiday: BentoItem[] = [
		{ id: 'cabin', title: 'The cabin had no wifi', description: 'Best week of the year.', image: '/img/photos/cottage.webp', href: '/cardstack', colSpan: 2, rowSpan: 2 },
		{ id: 'sea', title: 'Ankles only', image: '/img/photos/duck.webp', href: '/wavetext', colSpan: 2 },
		{ id: 'postcards', title: '9 cards sent', description: 'One arrived. It was for next door.' },
		{ id: 'boots', title: 'Worth the wet feet', image: '/img/photos/boots.webp', rowSpan: 2 },
		{ id: 'rain', title: 'We found a roof', description: 'It came with 40,000 books.', image: '/img/photos/library.webp', colSpan: 2 },
		{ id: 'socks', title: '7 socks lost', description: 'All of them left ones.' }
	];

	const cat: BentoItem[] = [
		{ id: 'cover', title: "The cat's annual report", description: 'Prepared by the cat. Checked by nobody.', image: '/img/photos/cat.webp', colSpan: 4, rowSpan: 2, class: 'cover' },
		{ id: 'sleep', title: '5,840', description: 'hours asleep. Up 3% on last year, and a personal best. The sunny spot by the window did most of the work.', colSpan: 2, rowSpan: 2, class: 'sleep' },
		{ id: 'birds', title: '212 birds seen', description: 'None caught. All of them told off.' },
		{ id: 'shelf', title: '31 things pushed off shelves', description: 'They knew what they did.' },
		{ id: 'boxes', title: '4 boxes tested', description: 'The bed they came with was not needed.' },
		{ id: 'baths', title: '0 baths', description: 'Target met.' }
	];

	const codeExplanation =
		'Each tile says how many columns and rows it wants, and CSS Grid fits them together. On a phone they all become one column. A tile with a picture shows it at full strength, and only darkens behind the words.';
</script>

<svelte:head>
	<title>Bento Grid — TFE / Svelte Templates</title>
	<meta name="description" content="Responsive Bento-box style grid component for Svelte 5." />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	{codeExplanation}
	tags={['Svelte 5', 'CSS Grid', 'Responsive', 'Layout']}
>
	{#snippet demo()}
		<div class="bg-section">
			<header class="bg-section__header">
				<h3>What we did on holiday</h3>
				<p>Pictures and words, in tiles of any size. Two of the pictures are links.</p>
			</header>
			<BentoGrid items={holiday} cols={4} />
		</div>

		<div class="bg-section">
			<header class="bg-section__header">
				<h3>A report worth reading</h3>
				<p>One picture, then figures. The big tile has its own <code>class</code>.</p>
			</header>
			<BentoGrid items={cat} cols={4} />
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr>
					<th>Prop</th>
					<th>Type</th>
					<th>Default</th>
					<th>Description</th>
				</tr>
			</thead>
			<tbody>
				<tr>
					<td><code>items</code></td>
					<td><code>BentoItem[]</code></td>
					<td>four samples</td>
					<td>Items to render. Each can declare title, description, icon, image, colSpan and rowSpan.</td>
				</tr>
				<tr>
					<td><code>cols</code></td>
					<td><code>number</code></td>
					<td><code>3</code></td>
					<td>Number of columns in the grid.</td>
				</tr>
				<tr>
					<td><code>gap</code></td>
					<td><code>number</code></td>
					<td><code>16</code></td>
					<td>Gap between cells in pixels.</td>
				</tr>
				<tr>
					<td><code>itemClass</code></td>
					<td><code>string</code></td>
					<td><code>''</code></td>
					<td>Additional class applied to every item.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	/* Ink on paper with a gold edge; paper on ink in the dark. */
	.bg-section :global(.bento-item) {
		background-color: light-dark(#fbf7ee, #151c29);
		border-color: light-dark(rgb(168 123 45 / 0.45), rgb(217 180 91 / 0.35));
		border-radius: 0.5rem;
		color: light-dark(#10151f, #f4f1ea);
	}
	.bg-section :global(.bento-title) {
		font-family: Georgia, serif;
		font-weight: 400;
	}
	.bg-section :global(.bento-description) {
		color: light-dark(#4a4f5c, #c9c5bb);
	}
	/* A short gold rule over the words on a tile with no picture. */
	.bg-section :global(.bento-content:first-child::before) {
		content: '';
		width: 2rem;
		border-top: 1px solid light-dark(#a87b2d, #d9b45b);
	}
	/* Narrow tiles need their room for words. Picture tiles keep theirs, as their shade is sized to it. */
	.bg-section :global(.bento-item:not(:has(img))) {
		padding: 0.875rem;
	}
	.bg-section :global(.bento-title) {
		font-size: 1.1rem;
		letter-spacing: 0;
	}
	/* The cover's picture sits on this until it arrives. */
	.bg-section :global(.cover) {
		background-image: linear-gradient(to right, light-dark(#f4ecd8, #10151f), light-dark(#e9dcbb, #1c2433));
	}
	.bg-section :global(.sleep) {
		background-image: linear-gradient(to bottom right, light-dark(#f4ecd8, #10151f), light-dark(#e9dcbb, #1c2433));
		/* The number is always as wide as its tile. */
		container-type: inline-size;
	}
	.bg-section :global(.sleep h3) {
		font-size: 34cqi;
		line-height: 1;
		color: light-dark(#8a6a1c, #d9b45b);
	}

	.bg-section {
		display: grid;
		gap: 12px;
	}
	.bg-section + .bg-section {
		margin-top: 28px;
	}
	.bg-section__header h3 {
		margin: 0 0 4px;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
		color: var(--fg-1);
	}
	.bg-section__header p {
		margin: 0;
		font-size: 13px;
		line-height: 1.5;
		color: var(--fg-2);
	}
</style>
