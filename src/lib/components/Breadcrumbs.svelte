<!--
  ============================================================
  Breadcrumbs — Hierarchical Path Navigation
  ============================================================
  WHAT — An ordered trail of links from a root (e.g. Home) to the current
  page, with the last item shown as plain text.

  WHY — Orientation in deep content hierarchies; collapses long paths so
  the row stays on one line on narrow screens.

  FEATURES
  - Last item rendered as text with aria-current="page"
  - Optional middle collapse to "…" via maxVisible, always keeping the
    first and last items
  - Custom separator string
  - Follows the page or system theme, with six colours you can change
    (see the notes in the script)

  ACCESSIBILITY
  - <nav aria-label="Breadcrumb"> wrapper around a semantic <ol>
  - aria-current="page" on the final item
  - Separators and the ellipsis are aria-hidden
  - Visible keyboard focus ring on links

  DEPENDENCIES — Zero. Pure Svelte 5 runes and scoped CSS.

  PERFORMANCE — One derived array; negligible.

  USAGE
      <Breadcrumbs items={[
        { label: 'Home', href: '/' },
        { label: 'Components', href: '/components' },
        { label: 'Breadcrumbs' }
      ]} />

  PROPS
  | Prop       | Type    | Default      | Description |
  |------------|---------|--------------|-------------|
  | items      | Crumb[] | required     | Trail items ({ label, href? }) |
  | separator  | string  | '/'          | Text between items |
  | maxVisible | number  | 0            | Collapse the middle when longer (0 = never) |
  | ariaLabel  | string  | 'Breadcrumb' | Label for the nav landmark |
  | class      | string  | ''           | Extra classes on the nav |
  ============================================================
-->
<script lang="ts">
	/*
	 * Breadcrumbs
	 *
	 * Hierarchical path navigation. Renders an ordered list of links from a
	 * conceptual root (e.g. Home) to the current page. The last item is
	 * rendered as plain text with aria-current="page" — it's not a link
	 * because it represents the page the user is already on.
	 *
	 * When the path is long, collapses the middle into a "..." marker so the
	 * row stays single-line on narrow screens. Always preserves the first and
	 * last items (the user always wants to see where they started and where
	 * they are now).
	 *
	 * Accessibility:
	 *   - <nav aria-label="Breadcrumb"> wrapper
	 *   - <ol> with semantic ordering
	 *   - aria-current="page" on the final item
	 *   - separators are aria-hidden so screen readers don't read "slash"
	 *
	 * Theming:
	 *   Six CSS custom properties declared on the .breadcrumbs selector,
	 *   each with a light and a dark value. They follow data-theme on the
	 *   page or a wrapper, and the system setting when there is neither.
	 *   - --breadcrumbs-fg            base text colour (slate-600 / slate-400)
	 *   - --breadcrumbs-fg-strong     hover + current label (slate-900 / slate-50)
	 *   - --breadcrumbs-link-hover-bg link hover background (slate-100 / slate-800)
	 *   - --breadcrumbs-focus-ring    keyboard focus outline (TFE blue / blue-400)
	 *   - --breadcrumbs-ellipsis-fg   "…" marker colour (slate-600 / slate-400)
	 *   - --breadcrumbs-separator-fg  divider colour (slate-300 / slate-600)
	 *
	 *   How overrides work: because the defaults are declared on
	 *   `.breadcrumbs` itself, an ancestor declaration on `:root` or `body`
	 *   inherits *into* the element but is then shadowed by the component's
	 *   own declaration. To retheme, target the breadcrumbs element with at
	 *   least equal specificity:
	 *
	 *     - higher-specificity ancestor combinator, e.g.
	 *           body .breadcrumbs { --breadcrumbs-focus-ring: #db2777; }
	 *     - a variant class on the element itself, e.g.
	 *           <Breadcrumbs class="brand-pink" ... />
	 *           .breadcrumbs.brand-pink { --breadcrumbs-focus-ring: #db2777; }
	 *     - a later .breadcrumbs { ... } declaration in source order
	 *
	 *   Bare `:root { --breadcrumbs-focus-ring: ... }` will NOT override
	 *   the defaults — that's a CSS cascade limitation of the inline-default
	 *   pattern, not a component bug. Same caveat applies to all components
	 *   in this library that follow this convention (Tooltip, Slider,
	 *   RatingStars).
	 *
	 *   If your switch uses a class such as `.dark`, replace
	 *   [data-theme='dark'] with it in the style block below.
	 *
	 * Usage:
	 *   <Breadcrumbs items={[
	 *     { label: 'Home', href: '/' },
	 *     { label: 'Components', href: '/components' },
	 *     { label: 'Breadcrumbs' }
	 *   ]} />
	 */

	export type Crumb = {
		label: string;
		href?: string;
	};

	type Props = {
		items: Crumb[];
		separator?: string;
		maxVisible?: number;
		ariaLabel?: string;
		class?: string;
	};

	let {
		items,
		separator = '/',
		maxVisible = 0,
		ariaLabel = 'Breadcrumb',
		class: className = ''
	}: Props = $props();

	type RenderItem = Crumb | { ellipsis: true };

	function buildVisible(crumbs: Crumb[], max: number): RenderItem[] {
		if (max <= 0 || crumbs.length <= max) return crumbs;
		// Always keep first and last; pad with last (max-2) items, then ellipsis
		const last = crumbs.slice(-(max - 2));
		return [crumbs[0], { ellipsis: true }, ...last];
	}

	const visible = $derived(buildVisible(items, maxVisible));
</script>

<nav aria-label={ariaLabel} class="breadcrumbs {className}">
	<ol class="breadcrumb-list">
		{#each visible as item, index (index)}
			<li class="breadcrumb-item">
				{#if 'ellipsis' in item}
					<span class="crumb-ellipsis" aria-hidden="true">…</span>
				{:else if index === visible.length - 1 || !item.href}
					<span class="crumb-current" aria-current={index === visible.length - 1 ? 'page' : undefined}>
						{item.label}
					</span>
				{:else}
					<a class="crumb-link" href={item.href}>{item.label}</a>
				{/if}
				{#if index !== visible.length - 1}
					<span class="crumb-sep" aria-hidden="true">{separator}</span>
				{/if}
			</li>
		{/each}
	</ol>
</nav>

<style>
	.breadcrumbs {
		color-scheme: light dark;
		/* Light-mode chrome tokens. To retheme, override these against a
		   higher-specificity selector that targets .breadcrumbs (see the
		   Theming section in the script docblock for the full pattern). */
		--breadcrumbs-fg: light-dark(#475569, #94a3b8);
		--breadcrumbs-fg-strong: light-dark(#0f172a, #f8fafc);
		--breadcrumbs-link-hover-bg: light-dark(#f1f5f9, #1e293b);
		--breadcrumbs-focus-ring: light-dark(#146ef5, #60a5fa);
		--breadcrumbs-ellipsis-fg: light-dark(#475569, #94a3b8);
		--breadcrumbs-separator-fg: light-dark(#cbd5e1, #475569);

		font-size: 0.875rem;
		line-height: 1.4;
		color: var(--breadcrumbs-fg);
	}

	:global([data-theme='light']) .breadcrumbs { color-scheme: light; }
	:global([data-theme='dark']) .breadcrumbs { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .breadcrumbs { color-scheme: light; }

	.breadcrumb-list {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.breadcrumb-item {
		display: inline-flex;
		align-items: center;
		min-width: 0;
	}

	.crumb-link {
		color: var(--breadcrumbs-fg);
		text-decoration: none;
		padding: 0.25rem 0.5rem;
		border-radius: 0.375rem;
		transition: background-color 0.15s ease, color 0.15s ease;
		max-width: 18ch;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.crumb-link:hover {
		background-color: var(--breadcrumbs-link-hover-bg);
		color: var(--breadcrumbs-fg-strong);
	}

	.crumb-link:focus-visible {
		outline: 2px solid var(--breadcrumbs-focus-ring);
		outline-offset: 2px;
	}

	.crumb-current {
		color: var(--breadcrumbs-fg-strong);
		font-weight: 500;
		padding: 0.25rem 0.5rem;
		max-width: 22ch;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.crumb-ellipsis {
		padding: 0.25rem 0.5rem;
		color: var(--breadcrumbs-ellipsis-fg);
		user-select: none;
	}

	.crumb-sep {
		color: var(--breadcrumbs-separator-fg);
		padding: 0 0.125rem;
		user-select: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.crumb-link {
			transition: none;
		}
	}

</style>
