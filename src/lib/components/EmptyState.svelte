<!--
  EmptyState — what to show when there's nothing to show: an empty list, a search
  that found nothing, or a page somebody hasn't filled in yet.

  Say what's missing and why, and offer a way on. The icon is only a decoration, and
  screen readers skip it, so put everything that matters in words.

  It has no colours of its own. It uses the ones around it, so it fits in light and dark.
  To make it bigger, set a bigger font-size on whatever it's in.

  No dependencies beyond Svelte 5.
  Start with:
    <EmptyState title="No letters">No bills either, so it isn't all bad.</EmptyState>
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	export interface EmptyStateProps {
		/** What's missing, in a few words. */
		title: string;
		/** A small drawing or picture. */
		icon?: Snippet;
		/** A sentence or two, written between the tags. */
		children?: Snippet;
		/** A button or a link that helps. */
		action?: Snippet;
		/** Takes the dashed line away. */
		plain?: boolean;
	}

	let { title, icon, children, action, plain = false }: EmptyStateProps = $props();
</script>

<div class={['tfe-empty', !plain && 'tfe-empty-dashed']} role="status">
	{#if icon}<div aria-hidden="true">{@render icon()}</div>{/if}
	<strong class="tfe-empty-title">{title}</strong>
	{#if children}<div class="tfe-empty-words">{@render children()}</div>{/if}
	{#if action}<div class="tfe-empty-action">{@render action()}</div>{/if}
</div>

<style>
	/* Everything's measured in em, so it all grows with the words. */
	.tfe-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.75em;
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		padding: 2.5em 1.5em;
		line-height: 1.5;
		text-align: center;
		overflow-wrap: anywhere;
	}

	.tfe-empty-dashed {
		border: 1px dashed;
		border-color: color-mix(in srgb, currentColor 40%, transparent);
		border-radius: 0.75em;
	}

	.tfe-empty-title {
		font-size: 1.25em;
		font-weight: 600;
		line-height: 1.3;
	}

	.tfe-empty-words {
		max-width: 32ch;
	}

	.tfe-empty-action {
		margin-top: 0.5em;
	}
</style>
