<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Number of columns, or a responsive string like '1 sm:2 md:3 lg:4' */
		columns?: number | string;
		/** Gap between items */
		gap?: string;
		/** Additional CSS classes */
		class?: string;
		children: Snippet;
	}

	let {
		columns = 3,
		gap = '1rem',
		class: className = '',
		children
	}: Props = $props();

	// If columns is a simple number, we apply it directly.
	// If it's a tailwind-like string (not fully supported without runtime parsing, 
	// but we can set a CSS variable for the base count).
	const colCount = $derived(typeof columns === 'number' ? columns : parseInt(columns.toString(), 10) || 3);
</script>

<div 
	class="masonry-grid {className}" 
	style:--masonry-cols={colCount}
	style:--masonry-gap={gap}
>
	{@render children()}
</div>

<style>
	.masonry-grid {
		column-count: var(--masonry-cols, 3);
		column-gap: var(--masonry-gap, 1rem);
		width: 100%;
	}

	/* Target children to avoid breaking inside */
	.masonry-grid > :global(*) {
		break-inside: avoid;
		margin-bottom: var(--masonry-gap, 1rem);
		display: inline-block;
		/* Count padding as part of the width, so items never spill into the next column. */
		box-sizing: border-box;
		width: 100%;
	}
</style>
