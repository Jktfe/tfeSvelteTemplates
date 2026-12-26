<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import MasonryGrid from '$lib/components/MasonryGrid.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	
	const shell = catalogShellPropsForSlug('/masonrygrid')!;

	const pictures = [
		{ name: 'cottage', caption: 'The key is under the third pot', height: 160 },
		{ name: 'door', caption: 'Round the back', height: 280 },
		{ name: 'books', caption: 'Returned, at last', height: 120 },
		{ name: 'kettle', caption: 'Watched. Still boiled.', height: 320 },
		{ name: 'library', caption: 'Quiet, please', height: 230 },
		{ name: 'sheep', caption: 'He was here first', height: 170 },
		{ name: 'umbrella', caption: 'Brought just in case', height: 260 },
		{ name: 'duck', caption: 'Busy morning on the pond', height: 140 }
	];
</script>

<ComponentPageShell {...shell.props}>
	{#snippet demo()}
		<div class="demo-layout">
			<MasonryGrid columns={3} gap="0.75rem">
				{#each pictures as { name, caption, height } (name)}
					<figure style:min-height="{height}px">
						<img src="/img/photos/{name}.webp" alt="" />
						<figcaption>{caption}</figcaption>
					</figure>
				{/each}
			</MasonryGrid>
		</div>
	{/snippet}
</ComponentPageShell>

<style>
	.demo-layout {
		padding: clamp(0.5rem, 3vw, 2rem);
		background: var(--surface-2);
		border-radius: 1rem;
		width: 100%;
	}
	/* Up to three columns, fewer when they would get too thin for the words (phones, large text). */
	.demo-layout :global(.masonry-grid) {
		column-width: 7.5rem;
	}
	/* The picture fills the figure; a tall caption (large text) makes both grow.
	   Two classes' worth of selector, to outrank the grid's own `display` for its children. */
	.demo-layout figure {
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		position: relative;
		margin: 0 0 0.75rem; /* the same as the grid's gap */
		overflow: hidden;
		border-radius: 0.75rem;
		background: #10151f; /* Keeps the white words readable until the picture arrives. */
	}
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	figcaption {
		position: relative;
		padding: 1.5rem 0.6rem 0.5rem;
		/* The shade is at full strength by the first line, however pale the picture. */
		background: linear-gradient(transparent, rgb(16 21 31 / 82%) 1.5rem);
		color: #f4f1ea;
		font-family: Georgia, serif;
		font-size: 0.85rem;
		overflow-wrap: anywhere;
	}
	@media (prefers-reduced-motion: no-preference) {
		img {
			transition: scale 0.4s;
		}
		figure:hover img {
			scale: 1.06;
		}
	}
</style>
