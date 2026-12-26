<!--
  Card — a box with an edge, for a row of things to read or open.

  Put your own heading inside. If there's a link in it, the whole card can be
  pressed, but a screen reader only hears the heading. Buttons and other links still
  work by themselves. It takes its colours from the words around it.

  No script at all, and no dependencies beyond Svelte 5.
  Start with <Card><h3><a href="/tortoise">Lost: one tortoise</a></h3></Card>
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface CardProps {
		/** The heading and the words. */
		children: Snippet;
		/** An img or an svg, for the top of the card. */
		picture?: Snippet;
		/** Buttons for the bottom. In a row of cards, they line up. */
		buttons?: Snippet;
	}
</script>

<script lang="ts">
	let { children, picture, buttons }: CardProps = $props();
</script>

<div class="tfe-card">
	{#if picture}<div class="tfe-card-picture">{@render picture()}</div>{/if}
	<div class="tfe-card-words">{@render children()}</div>
	{#if buttons}<div class="tfe-card-buttons">{@render buttons()}</div>{/if}
</div>

<style>
	/* Plenty of sites have a .card of their own, and their rules for it would land on ours. */
	.tfe-card {
		--edge: 0.75rem;
		position: relative;
		isolation: isolate; /* Keeps the z-index below inside this card. */
		display: flex;
		flex-direction: column;
		min-width: 0;
		border: 1px solid;
		border-color: color-mix(in srgb, currentColor 25%, transparent);
		border-radius: var(--edge);
		background: var(--card-paper, color-mix(in srgb, currentColor 4%, transparent));
		overflow-wrap: break-word;
	}

	.tfe-card-words {
		display: grid;
		grid-template-columns: minmax(0, 1fr); /* So a long word breaks, and doesn't push the card wider. */
		gap: 0.5rem;
		padding: 1rem;
	}

	.tfe-card-buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: auto; /* Pushes them to the bottom, however few words there are. */
		padding: 0 1rem 1rem;
	}

	/* The link in the heading stretches over the whole card, so you can press anywhere. */
	.tfe-card :global(:is(h1, h2, h3, h4, h5, h6) a) {
		position: static;
		z-index: auto; /* In a flex heading, a z-index would lift it over the buttons. */
		outline: none; /* The ring goes round the whole card instead: see below. */
	}

	.tfe-card :global(:is(h1, h2, h3, h4, h5, h6) a::after) {
		content: '';
		position: absolute;
		inset: -1px; /* Over the card's edge too. */
		border-radius: var(--edge);
	}

	.tfe-card :global(:is(h1, h2, h3, h4, h5, h6) a:focus-visible::after) {
		outline: 3px solid currentColor;
		outline-offset: 2px;
	}

	/* Not on a phone, where it would stay lit after a tap. */
	@media (hover: hover) {
		.tfe-card :global(:is(h1, h2, h3, h4, h5, h6) a:hover) {
			text-decoration: underline;
		}

		.tfe-card :global(:is(h1, h2, h3, h4, h5, h6) a:hover::after) {
			border: 2px solid;
			box-shadow: 0 0.4rem 1rem rgb(0 0 0 / 0.2);
		}
	}

	/* From here on, :where() means that any style of your own wins over ours. */
	:where(.tfe-card-words) > :global(:where(*)) {
		margin: 0;
	}

	:where(.tfe-card-picture) > :global(:where(img, svg)),
	:where(.tfe-card-picture) > :global(:where(picture) > :where(img)) {
		display: block;
		width: 100%;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		border-radius: calc(var(--edge) - 1px) calc(var(--edge) - 1px) 0 0;
	}

	/* Anything else you can press sits above the stretched link. */
	:where(.tfe-card) :global(:where(a, button, input, select, textarea, label, summary)) {
		position: relative;
		z-index: 1;
	}
</style>
