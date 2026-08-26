<!--
  ============================================================
  SplitView — Resizable two-pane layout with keyboard + touch
  ============================================================

  WHAT IT DOES
  A two-pane layout separated by a draggable splitter. Supports
  horizontal (left/right) and vertical (top/bottom) orientations,
  pixel-level min/max constraints, keyboard nudging, double-click
  to collapse, and a bindable primary-pane size. Zero dependencies;
  pure pointer events + CSS.

  FEATURES
  - Horizontal (side-by-side) and vertical (stacked) orientations
  - Pointer + touch drag on the splitter
  - Arrow-key nudging when the splitter is focused
  - Home/End keys to collapse / restore the primary pane
  - Double-click splitter to toggle the primary pane collapsed
  - `bind:primarySize` so parents can persist the size in localStorage
    or feed it into another layout
  - Min / max size constraints in pixels (default 80px / ∞)
  - Primary pane and secondary pane rendered via Snippet props, so
    consumers drop in anything: a DataGrid, a sidebar, a Map, a
    Markdown editor — no slot gymnastics
  - Reduced-motion friendly (no animated drag, just the live follow)
  - Resize handle is `role="separator"` with full ARIA for AT users

  ACCESSIBILITY
  - role="separator" on the splitter, aria-orientation matches
    the layout, aria-valuenow / aria-valuemin / aria-valuemax
    reflect the current primary-pane size in pixels
  - Splitter is keyboard-focusable (Tab → it); focus ring honours
    the global focus-visible contract
  - Home collapses primary to its minimum; End restores to its
    last user-set size (or the default if never set)
  - prefers-reduced-motion: drag is immediate, no easing

  USAGE
  Horizontal sidebar + content:

      <script>
          let size = $state(280);
      </script>

      <SplitView bind:primarySize={size} minPrimary={180} maxPrimary={500}>
          {#snippet primary()}
              <Sidebar />
          {/snippet}
          {#snippet secondary()}
              <MainContent />
          {/snippet}
      </SplitView>

  Vertical (header + scrolling body):

      <SplitView orientation="vertical" bind:primarySize={headerHeight}>
          {#snippet primary()}<Header />{/snippet}
          {#snippet secondary()}<ScrollBody />{/snippet}
      </SplitView>

  THEMING
  All chrome — track background, divider, hover/focus glow,
  thumb halo. No brand or semantic tokens; the splitter is
  pure structural chrome so the whole token set flips together
  under `prefers-color-scheme: dark`.

  PROPS
  | Prop          | Type                                | Default     |
  |---------------|-------------------------------------|-------------|
  | orientation   | 'horizontal' \| 'vertical'          | 'horizontal'|
  | primarySize   | number (bindable, px)               | 280         |
  | minPrimary    | number (px)                         | 80          |
  | maxPrimary    | number (px)                         | Infinity    |
  | collapsed     | boolean (bindable)                  | false       |
  | ariaLabel     | string                              | 'Resize splitter' |
  | primary       | Snippet                             | required    |
  | secondary     | Snippet                             | required    |
  | class         | string                              | ''          |
  ============================================================
-->

<script lang="ts">
	import { untrack, type Snippet } from 'svelte';

	export type SplitViewOrientation = 'horizontal' | 'vertical';

	interface Props {
		orientation?: SplitViewOrientation;
		primarySize?: number;
		minPrimary?: number;
		maxPrimary?: number;
		collapsed?: boolean;
		ariaLabel?: string;
		primary: Snippet;
		secondary: Snippet;
		class?: string;
	}

	let {
		orientation = 'horizontal',
		primarySize = $bindable(280),
		minPrimary = 80,
		maxPrimary = Infinity,
		collapsed = $bindable(false),
		ariaLabel = 'Resize splitter',
		primary,
		secondary,
		class: extraClass = ''
	}: Props = $props();

	let containerEl: HTMLDivElement | undefined = $state();
	let splitterEl: HTMLDivElement | undefined = $state();
	let lastExpandedSize = $state(primarySize);
	let isDragging = $state(false);

	// The size we actually render with. When collapsed we collapse
	// to the minimum so the splitter still sits at a sensible spot
	// (and the primary pane can show its collapsed affordance).
	const effectiveSize = $derived(collapsed ? Math.min(minPrimary, primarySize) : primarySize);

	// Inline size for the primary pane — width for horizontal, height for vertical.
	const primaryStyle = $derived(
		orientation === 'horizontal' ? `width: ${effectiveSize}px;` : `height: ${effectiveSize}px;`
	);

	function clamp(value: number, min: number, max: number) {
		if (value < min) return min;
		if (value > max) return max;
		return value;
	}

	function sizeFromPointer(clientX: number, clientY: number): number {
		if (!containerEl) return primarySize;
		const rect = containerEl.getBoundingClientRect();
		return orientation === 'horizontal' ? clientX - rect.left : clientY - rect.top;
	}

	function startDrag(event: PointerEvent) {
		if (event.button !== 0 && event.pointerType === 'mouse') return;
		event.preventDefault();
		(splitterEl as HTMLElement | undefined)?.setPointerCapture(event.pointerId);
		isDragging = true;
		if (collapsed) collapsed = false;
		lastExpandedSize = primarySize;
	}

	function moveDrag(event: PointerEvent) {
		if (!isDragging) return;
		const raw = sizeFromPointer(event.clientX, event.clientY);
		primarySize = clamp(raw, minPrimary, maxPrimary);
	}

	function endDrag(event: PointerEvent) {
		if (!isDragging) return;
		isDragging = false;
		(splitterEl as HTMLElement | undefined)?.releasePointerCapture(event.pointerId);
	}

	function nudgeBy(delta: number) {
		if (collapsed) {
			collapsed = false;
			primarySize = clamp(lastExpandedSize, minPrimary, maxPrimary);
			return;
		}
		primarySize = clamp(primarySize + delta, minPrimary, maxPrimary);
	}

	function collapseOrRestore() {
		if (collapsed) {
			collapsed = false;
			primarySize = clamp(lastExpandedSize, minPrimary, maxPrimary);
		} else {
			lastExpandedSize = primarySize;
			collapsed = true;
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
			event.preventDefault();
			nudgeBy(-16);
		} else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
			event.preventDefault();
			nudgeBy(16);
		} else if (event.key === 'Home') {
			event.preventDefault();
			lastExpandedSize = primarySize;
			collapsed = true;
		} else if (event.key === 'End') {
			event.preventDefault();
			collapsed = false;
			primarySize = clamp(lastExpandedSize, minPrimary, maxPrimary);
		} else if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			collapseOrRestore();
		}
	}

	// If minPrimary or maxPrimary ever shift (e.g. parent state), pull
	// primarySize back into range. `untrack` so this only fires when
	// the bounds themselves change, not on every keystroke.
	$effect(() => {
		untrack(() => {
			if (primarySize < minPrimary) primarySize = minPrimary;
			else if (primarySize > maxPrimary) primarySize = maxPrimary;
		});
	});
</script>

<div
	bind:this={containerEl}
	class="split-view split-view-{orientation} {isDragging ? 'is-dragging' : ''} {extraClass}"
	data-orientation={orientation}
>
	<div class="pane pane-primary" style={primaryStyle} data-collapsed={collapsed}>
		{@render primary()}
	</div>

	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<div
		bind:this={splitterEl}
		class="splitter splitter-{orientation}"
		role="separator"
		aria-orientation={orientation}
		aria-label={ariaLabel}
		aria-valuenow={Math.round(primarySize)}
		aria-valuemin={minPrimary}
		aria-valuemax={Number.isFinite(maxPrimary) ? maxPrimary : undefined}
		tabindex="0"
		onpointerdown={startDrag}
		onpointermove={moveDrag}
		onpointerup={endDrag}
		onpointercancel={endDrag}
		onkeydown={handleKeydown}
		ondblclick={collapseOrRestore}
	>
		<span class="splitter-grip" aria-hidden="true"></span>
	</div>

	<div class="pane pane-secondary">
		{@render secondary()}
	</div>
</div>

<style>
	.split-view {
		display: flex;
		width: 100%;
		height: 100%;
		min-width: 0;
		min-height: 0;
		/* Chrome tokens (theme-support: full — every value below flips
		   in the @media (prefers-color-scheme: dark) block). No brand
		   or semantic tokens: the splitter is pure structural chrome. */
		--sv-bg: #ffffff;
		--sv-divider: #e5e7eb;
		--sv-splitter-bg: #f3f4f6;
		--sv-splitter-fg: #9ca3af;
		--sv-splitter-hover-bg: #e5e7eb;
		--sv-splitter-focus-ring: #2563eb;
		--sv-collapsed-bg: #f9fafb;
	}

	.split-view-horizontal {
		flex-direction: row;
	}

	.split-view-vertical {
		flex-direction: column;
	}

	.split-view.is-dragging {
		/* Prevent text selection while the user drags the splitter */
		user-select: none;
		cursor: inherit;
	}

	.split-view-horizontal.is-dragging {
		cursor: col-resize;
	}

	.split-view-vertical.is-dragging {
		cursor: row-resize;
	}

	.pane {
		min-width: 0;
		min-height: 0;
		overflow: auto;
		background: var(--sv-bg);
	}

	.pane-primary[data-collapsed='true'] {
		background: var(--sv-collapsed-bg);
	}

	.splitter {
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--sv-splitter-bg);
		color: var(--sv-splitter-fg);
		touch-action: none;
		transition: background-color 120ms ease-out;
	}

	.split-view-horizontal .splitter {
		width: 8px;
		cursor: col-resize;
		border-left: 1px solid var(--sv-divider);
		border-right: 1px solid var(--sv-divider);
	}

	.split-view-vertical .splitter {
		height: 8px;
		cursor: row-resize;
		border-top: 1px solid var(--sv-divider);
		border-bottom: 1px solid var(--sv-divider);
	}

	.splitter:hover,
	.split-view.is-dragging .splitter {
		background: var(--sv-splitter-hover-bg);
	}

	.splitter:focus-visible {
		outline: 2px solid var(--sv-splitter-focus-ring);
		outline-offset: 1px;
		z-index: 1;
	}

	.splitter-grip {
		display: block;
		background: currentColor;
		opacity: 0.55;
		border-radius: 2px;
	}

	.split-view-horizontal .splitter-grip {
		width: 2px;
		height: 28px;
	}

	.split-view-vertical .splitter-grip {
		width: 28px;
		height: 2px;
	}

	@media (prefers-color-scheme: dark) {
		.split-view {
			--sv-bg: #0f172a;
			--sv-divider: #1f2937;
			--sv-splitter-bg: #111827;
			--sv-splitter-fg: #6b7280;
			--sv-splitter-hover-bg: #1f2937;
			--sv-splitter-focus-ring: #60a5fa;
			--sv-collapsed-bg: #0b1220;
		}
	}
</style>
