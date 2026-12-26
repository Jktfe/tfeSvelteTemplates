<!--
  ShuffleGrid — press a button, and the cards shuffle. The ones that match glide to
  their new places, and the rest go.

  Give each item some tags, and the buttons make themselves. An item can have several.

  An item with an href is a real link. To draw your own cards, pass a snippet called `card`.

  Nothing to install. The gliding comes with Svelte.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface ShuffleGridItem {
		id: string;
		title: string;
		text?: string;
		/** An emoji, shown large. */
		icon?: string;
		/** The address of a picture, shown across the top. */
		image?: string;
		/** Where the card goes when it's pressed. */
		href?: string;
		/** Each different tag becomes a button. */
		tags?: string[];
	}

	export interface ShuffleGridProps<Item extends ShuffleGridItem = ShuffleGridItem> {
		items: Item[];
		/** What the cards are. Screen readers say it. */
		label: string;
		/** The tag that's chosen, or '' for everything. Use bind:filter to read or change it. */
		filter?: string;
		/** The words on the button that shows everything. */
		all?: string;
		/** Draws the inside of each card your way. */
		card?: Snippet<[item: Item]>;
	}
</script>

<script lang="ts" generics="Item extends ShuffleGridItem">
	import { flip } from 'svelte/animate';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fade } from 'svelte/transition';

	let { items, label, filter = $bindable(''), all = 'All', card }: ShuffleGridProps<Item> = $props();

	const withTag = (tag: string) => items.filter((item) => !tag || item.tags?.includes(tag));

	const tags = $derived([...new Set(items.flatMap((item) => item.tags ?? []).filter(Boolean))]);
	// If the chosen tag has gone from the list, show everything.
	const chosen = $derived(tags.includes(filter) ? filter : '');
	const showing = $derived(withTag(chosen));
	const duration = $derived(prefersReducedMotion.current ? 0 : 350);
</script>

<section class="shuffle-grid" aria-label={label}>
	{#if tags.length}
		<div class="tfe-shuffle-filters" role="group" aria-label="Show">
			{#each ['', ...tags] as tag (tag)}
				<button type="button" aria-pressed={tag === chosen} onclick={() => (filter = tag)}>
					{tag || all} <span>{withTag(tag).length}</span>
				</button>
			{/each}
		</div>
		<p class="tfe-shuffle-count" role="status">{showing.length} of {items.length}</p>
	{/if}

	<ul role="list">
		{#each showing as item (item.id)}
			<!-- Only fade cards in. Fading them out too makes them jump if they're called back halfway. -->
			<li animate:flip={{ duration }} in:fade={{ duration }}>
				<svelte:element this={item.href ? 'a' : 'div'} class="tfe-shuffle-card" href={item.href}>
					{#if card}
						{@render card(item)}
					{:else}
						{#if item.image}<img src={item.image} alt="" loading="lazy" />{/if}
						{#if item.icon}<span class="tfe-shuffle-icon" aria-hidden="true">{item.icon}</span>{/if}
						<strong>{item.title}</strong>
						{#if item.text}<span>{item.text}</span>{/if}
					{/if}
				</svelte:element>
			</li>
		{/each}
	</ul>
</section>

<style>
	.shuffle-grid {
		color-scheme: light dark;
		--sg-card: light-dark(white, #171c26);
		--sg-line: light-dark(#d6d3cd, #3d4452);
		--sg-chosen: light-dark(#10151f, #d9b45b);
		width: 100%;
		color: light-dark(#10151f, #f4f1ea);
	}
	:global([data-theme='light']) .shuffle-grid {
		color-scheme: light;
	}
	:global([data-theme='dark']) .shuffle-grid {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .shuffle-grid {
		color-scheme: light;
	}

	.tfe-shuffle-filters {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	button {
		min-height: 44px;
		padding: 0.25rem 1rem;
		border: 1px solid var(--sg-line);
		border-radius: 999px;
		background: var(--sg-card);
		color: inherit;
		font: inherit;
		overflow-wrap: anywhere;
		cursor: pointer;
	}
	button span {
		opacity: 0.75;
		font-size: 0.85em;
	}
	button[aria-pressed='true'] {
		border-color: var(--sg-chosen);
		background: var(--sg-chosen);
		color: light-dark(white, #10151f);
	}
	.tfe-shuffle-count {
		margin: 0.75rem 0;
		font-size: 0.875rem;
	}

	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(var(--shuffle-grid-card, 11rem), 100%), 1fr));
		gap: 1rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.tfe-shuffle-card {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		height: 100%;
		padding: 1rem;
		overflow: hidden;
		border: 1px solid var(--sg-line);
		border-radius: 0.75rem;
		background: var(--sg-card);
		color: inherit;
		text-decoration: none;
		overflow-wrap: anywhere;
	}
	.tfe-shuffle-icon {
		font-size: 2.5rem;
		line-height: 1.2;
	}
	img {
		width: calc(100% + 2rem);
		max-width: none;
		margin: -1rem -1rem 0.5rem;
		aspect-ratio: 3 / 2;
		object-fit: cover;
	}

	button:focus-visible,
	a:focus-visible {
		outline: 3px solid var(--sg-chosen);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		button:hover,
		a:hover {
			border-color: var(--sg-chosen);
		}
	}
</style>
