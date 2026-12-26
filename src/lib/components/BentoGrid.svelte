<!--
  ============================================================
  BentoGrid - Responsive Bento Box Layout
  ============================================================

  🎯 WHAT IT DOES
  Creates a flexible, responsive grid system inspired by "Bento box" designs.
  Tiles can span multiple columns and rows, automatically reflowing on
  smaller screens for optimal viewing.

  ✨ FEATURES
  • Responsive CSS Grid layout
  • Customizable column and row spans
  • Hover animations and interactive states
  • Dark mode support
  • Accessible semantic structure

  ♿ ACCESSIBILITY
  • Keyboard: Tiles with an href are ordinary links
  • Screen readers: Proper semantic markup (section/article)
  • Motion: Respects prefers-reduced-motion (disables hover scale)

  📦 DEPENDENCIES
  Zero external dependencies (Pure CSS + Svelte)

  ⚡ PERFORMANCE
  • High performance using CSS Grid
  • Suitable for dashboards, feature showcases, and bento portfolios

  🎨 USAGE
  <BentoGrid items={myItems} cols={3} gap={16} />

  📋 PROPS
  | Prop | Type | Default | Description |
  |------|------|---------|-------------|
  | items | BentoItem[] | required | Tiles to display in the grid |
  | cols | number | 3 | Max columns at large screen sizes |
  | gap | number \| string | 16 | Space between tiles |
  | class | string | '' | Container CSS classes |
  | itemClass | string | '' | Global tile CSS classes |

  ============================================================
-->

<script lang="ts">
	// The prop shapes live here, next to the component, so a reader who copies this
	// one file has everything they need. The site's own pages import them from here too.
	export interface BentoGridProps {
		items: BentoItem[];
		cols?: number;
		gap?: number | string;
		class?: string;
		itemClass?: string;
	}
	export interface BentoItem {
		id: string | number;
		title: string;
		description?: string;
		icon?: string;
		image?: string;
		colSpan?: number;
		rowSpan?: number;
		class?: string;
		href?: string;
	}

	// Four sample tiles, so a bare <BentoGrid /> shows something. Pass your
	// own items for real use; `class` is passed through to the tile untouched.
	const DEFAULT_ITEMS: BentoItem[] = [
		{ id: 1, title: "The cat's annual report", description: '5,840 hours asleep. A personal best.', colSpan: 2, rowSpan: 2 },
		{ id: 2, title: '212 birds watched', description: 'None caught. All of them told off.' },
		{ id: 3, title: '0 baths', description: 'Target met.' },
		{ id: 4, title: '31 things pushed off shelves', description: 'They knew what they did.', colSpan: 3 }
	];
	let {
		items = DEFAULT_ITEMS,
		cols = 3,
		gap = 16,
		class: className = '',
		itemClass = ''
	}: BentoGridProps = $props();
</script>

<div
	class="bento-grid {className}"
	style="--bento-cols: {cols}; --bento-gap: {typeof gap === 'number' ? `${gap}px` : gap};"
>
	{#each items as item (item.id)}
		<svelte:element
			this={item.href ? 'a' : 'div'}
			href={item.href}
			role={item.href ? undefined : 'article'}
			class="bento-item {item.class || ''} {itemClass}"
			style="--col-span: {item.colSpan || 1}; --row-span: {item.rowSpan || 1};"
		>
			{#if item.image}
				<!-- No alt text, because the title beside it already says what this is. -->
				<div class="bento-image-container">
					<img src={item.image} alt="" class="bento-image" loading="lazy" />
				</div>
			{/if}

			<div class="bento-content">
				{#if item.icon}
					<span class="bento-icon" aria-hidden="true">{item.icon}</span>
				{/if}
				<div class="bento-text">
					<h3 class="bento-title">{item.title}</h3>
					{#if item.description}
						<p class="bento-description">{item.description}</p>
					{/if}
				</div>
			</div>
		</svelte:element>
	{/each}
</div>

<style>
	/* ============================================================ */
	/* GRID CONTAINER */
	/* This setup creates the responsive "Bento" look using CSS Grid */
	/* ============================================================ */

	.bento-grid {
		color-scheme: light dark;
		display: grid;
		gap: var(--bento-gap);
		/* On mobile, we default to 1 column. On desktop, we use the prop. */
		grid-template-columns: repeat(1, minmax(0, 1fr));
		width: 100%;
	}

	:global([data-theme='light']) .bento-grid { color-scheme: light; }
	:global([data-theme='dark']) .bento-grid { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .bento-grid { color-scheme: light; }

	@media (min-width: 768px) {
		.bento-grid {
			grid-template-columns: repeat(var(--bento-cols), minmax(0, 1fr));
			/* Allow items to span multiple rows based on their content */
			grid-auto-rows: minmax(150px, auto);
		}
	}

	/* ============================================================ */
	/* GRID ITEMS (THE TILES) */
	/* Each tile can be styled uniquely or use global defaults */
	/* ============================================================ */

	.bento-item {
		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		overflow: hidden;
		border-radius: 1rem;
		border: 1px solid light-dark(rgba(0, 0, 0, 0.1), rgba(255, 255, 255, 0.1));
		background-color: light-dark(white, #1f2937);
		padding: 1.5rem;
		transition: transform 0.3s ease, box-shadow 0.3s ease;
		text-decoration: none;
		color: light-dark(#111827, #f3f4f6);
		min-height: 200px;
	}

	@media (min-width: 768px) {
		.bento-item {
			grid-column: span var(--col-span, 1);
			grid-row: span var(--row-span, 1);
		}
	}

	.bento-item:hover {
		transform: translateY(-4px);
		box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
	}

	/* ============================================================ */
	/* CONTENT & LAYOUT */
	/* ============================================================ */

	.bento-content {
		position: relative;
		z-index: 10;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		overflow-wrap: anywhere; /* Long words wrap, so the tile's edge doesn't cut them off. */
	}

	.bento-icon {
		font-size: 2rem;
		line-height: 1;
	}

	.bento-title {
		margin: 0;
		font-size: 1.25rem;
		font-weight: 700;
		letter-spacing: -0.025em;
	}

	.bento-description {
		margin: 0.25rem 0 0;
		font-size: 0.875rem;
		color: light-dark(#4b5563, #cbd5e1);
		line-height: 1.5;
	}

	/* ============================================================ */
	/* IMAGE HANDLING */
	/* Images fill the tile background but stay behind the text */
	/* ============================================================ */

	.bento-image-container {
		position: absolute;
		inset: 0;
		z-index: 0;
	}

	.bento-image {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform 0.5s ease;
	}

	/*
	 * Words on a picture are white on a dark fade, in both themes. The fade is only as
	 * tall as the words, so the rest of the picture keeps its colours. Even over a white
	 * picture, the words can still be read.
	 */
	.bento-image-container + .bento-content {
		margin: auto -1.5rem -1.5rem; /* Always at the bottom, and out to the edges of the tile. */
		padding: 3rem 1.5rem 1.5rem;
		background: linear-gradient(transparent, rgb(0 0 0 / 0.65) 3rem);
		color: white;
	}

	.bento-image-container + .bento-content .bento-description {
		color: inherit;
	}

	.bento-item:hover .bento-image {
		transform: scale(1.05); /* Gentle zoom on hover */
	}

	/* ============================================================ */
	/* ACCESSIBILITY */
	/* ============================================================ */

	@media (prefers-reduced-motion: reduce) {
		.bento-item, .bento-image {
			transition: none;
			transform: none !important;
		}
	}

	/* Focus state for keyboard users */
	.bento-item:focus-visible {
		outline: 2px solid #3b82f6;
		outline-offset: 2px;
	}
</style>
