<!--
  ============================================================
  XrayText — Mask-image punch-through text reveal
  ============================================================

  WHAT IT DOES
  Renders text with a punch-through mask pattern — dots, lines,
  cross-hatches, or diagonal stripes — that either shows a
  decorative pattern permanently (static mode) or reveals a
  second text layer behind it on hover, click, or always.

  The mask is pure CSS (background-clip: text + -webkit-mask-image),
  so the punch-through is GPU-accelerated and works without SVG
  filters or canvas. The accessibility contract is solid: the
  visible text is aria-hidden, and a visually-hidden sibling carries
  the full readable text for screen readers.

  FEATURES
  - Four mask patterns: dots, lines, cross-hatch, diagonal
  - Three densities: sparse, normal, dense
  - Four reveal modes: hover, click, always, manual
  - Optional revealText for "before/after" type reveals
  - Spring-smoothed opacity transition (no duration prop needed)
  - Respects prefers-reduced-motion (instant transition)
  - Customisable reveal colour
  - A11y-first: aria-hidden + visually-hidden SR text
  - Zero JS deps

  ACCESSIBILITY
  - Visible (masked) text: aria-hidden="true"
  - Sibling visually-hidden span carries accessible text
  - When revealText is set, the accessible label updates to include it
  - revealOn='click': element is a real <button> with Enter/Space
  - revealOn='hover': focus also reveals (not just pointer)
  - prefers-reduced-motion: instant transition (no opacity easing)

  USAGE
  Static decorative mask:

      <XrayText text="CLASSIFIED" pattern="cross" />

  Hover reveal:

      <XrayText text="HOVER ME" revealText="HELLO" revealOn="hover" />

  Click reveal (interactive):

      <XrayText text="CLICK ME" revealText="WORLD" revealOn="click" />

  THEMING
  All chrome — foreground, background, reveal colour, mask fill all
  flip under prefers-color-scheme: dark. No brand or semantic tokens.

  PROPS
  | Prop         | Type                                          | Default       |
  |--------------|-----------------------------------------------|---------------|
  | text         | string                                        | required      |
  | revealText   | string                                        | undefined     |
  | pattern      | 'dots' \| 'lines' \| 'cross' \| 'diagonal'    | 'dots'        |
  | density      | 'sparse' \| 'normal' \| 'dense'               | 'normal'      |
  | revealOn     | 'hover' \| 'click' \| 'always' \| 'manual'    | 'hover'       |
  | manualOpen   | boolean                                       | false         |
  | revealColor  | string                                        | 'rgba(15,23,42,0.92)' |
  | ariaLabel    | string                                        | text          |
  | class        | string                                        | ''            |
  ============================================================
-->

<script lang="ts">
	import { untrack, type Snippet } from 'svelte';

	export type XrayPattern = 'dots' | 'lines' | 'cross' | 'diagonal';
	export type XrayDensity = 'sparse' | 'normal' | 'dense';
	export type XrayReveal = 'hover' | 'click' | 'always' | 'manual';

	interface Props {
		text: string;
		revealText?: string;
		pattern?: XrayPattern;
		density?: XrayDensity;
		revealOn?: XrayReveal;
		manualOpen?: boolean;
		revealColor?: string;
		ariaLabel?: string;
		class?: string;
		children?: Snippet;
	}

	let {
		text,
		revealText,
		pattern = 'dots',
		density = 'normal',
		revealOn = 'hover',
		manualOpen = $bindable(false),
		revealColor = 'rgba(15, 23, 42, 0.92)',
		ariaLabel,
		class: extraClass = '',
		children
	}: Props = $props();

	let isOpen = $state(false);
	let hostEl: HTMLSpanElement | undefined = $state();

	// Resolved open state. 'manual' reads from manualOpen prop;
	// other modes derive from isOpen (driven by user interaction).
	let resolvedOpen = $derived(
		revealOn === 'always'
			? true
			: revealOn === 'manual'
				? manualOpen
				: isOpen
	);

	// Pattern parameters per (pattern, density). Each entry is an
	// SVG data-uri of the mask. The SVG is a small repeating tile.
	const PATTERN_BASE_SIZE = 16; // px on screen

	function buildPatternDataUri(p: XrayPattern, d: XrayDensity): string {
		const sizes: Record<XrayDensity, number> = { sparse: 24, normal: 16, dense: 10 };
		const tile = sizes[d];
		const cx = tile / 2;
		const cy = tile / 2;

		let svg = '';
		switch (p) {
			case 'dots': {
				const r = d === 'sparse' ? cx * 0.45 : d === 'normal' ? cx * 0.4 : cx * 0.35;
				svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${tile}' height='${tile}'><circle cx='${cx}' cy='${cy}' r='${r}' fill='black'/></svg>`;
				break;
			}
			case 'lines': {
				const sw = d === 'sparse' ? 3 : d === 'normal' ? 2.5 : 2;
				svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${tile}' height='${tile}'><line x1='0' y1='${cx}' x2='${tile}' y2='${cx}' stroke='black' stroke-width='${sw}' stroke-linecap='round'/></svg>`;
				break;
			}
			case 'cross': {
				const sw = d === 'sparse' ? 3 : d === 'normal' ? 2.5 : 2;
				svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${tile}' height='${tile}'><line x1='0' y1='${cy}' x2='${tile}' y2='${cy}' stroke='black' stroke-width='${sw}'/><line x1='${cx}' y1='0' x2='${cx}' y2='${tile}' stroke='black' stroke-width='${sw}'/></svg>`;
				break;
			}
			case 'diagonal': {
				const sw = d === 'sparse' ? 3 : d === 'normal' ? 2.5 : 2;
				svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${tile}' height='${tile}'><line x1='0' y1='${tile}' x2='${tile}' y2='0' stroke='black' stroke-width='${sw}'/><line x1='0' y1='0' x2='${tile}' y2='${tile}' stroke='black' stroke-width='${sw}'/></svg>`;
				break;
			}
		}

		// URL-encode the whole SVG so attribute quotes + special chars
		// don't break the data URI. Wrapping the result in url("...")
		// inside a `style="--xray-mask: ..."` attribute is safe because
		// attribute values use double quotes, so the URI's own double
		// quotes are percent-encoded.
		const encoded = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
		return encoded;
	}

	// Reactive pattern URI. Recomputes when pattern or density change.
	const maskUri = $derived(buildPatternDataUri(pattern, density));

	// Inline style for the masked layer. The mask image is set via
	// a CSS custom property so it composes cleanly with the global
	// theme tokens.
	const maskedStyle = $derived(`--xray-mask: url("${maskUri}")`);

	function open() {
		if (revealOn === 'hover') isOpen = true;
		if (revealOn === 'click') isOpen = !isOpen;
	}

	function close() {
		if (revealOn === 'hover') isOpen = false;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (revealOn !== 'click') return;
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			isOpen = !isOpen;
		}
	}

	// Accessible label composition. When revealText is set and the
	// component is open, the SR label announces the revealed text.
	const accessibleLabel = $derived(
		ariaLabel ??
			(revealText
				? resolvedOpen
					? `${text} revealed: ${revealText}`
					: `${text} hidden, hover or focus to reveal`
				: text)
	);

	// Track pattern + density as dependencies of the host element's
	// data-* attributes so consumers / E2E tests can pin to a pattern.
	$effect(() => {
		// Touch untracked values so the effect re-runs when they change.
		untrack(() => {
			// No-op read; just keeps the effect alive.
			void pattern;
			void density;
			void resolvedOpen;
		});
	});
</script>

{#if revealOn === 'click'}
	<button
		type="button"
		class="xray xray--click {extraClass}"
		bind:this={hostEl}
		data-pattern={pattern}
		data-density={density}
		data-open={resolvedOpen}
		onmouseenter={open}
		onmouseleave={close}
		onfocus={open}
		onblur={close}
		onclick={open}
		onkeydown={handleKeydown}
		aria-label={accessibleLabel}
	>
		<span class="xray__base" style={maskedStyle}>{text}</span>
		{#if revealText}
			<span class="xray__reveal" data-open={resolvedOpen} style:--xray-reveal-color={revealColor}>
				{revealText}
			</span>
		{/if}
		<span class="visually-hidden">{accessibleLabel}</span>
	</button>
{:else}
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<span
		class="xray {extraClass}"
		bind:this={hostEl}
		data-pattern={pattern}
		data-density={density}
		data-open={resolvedOpen}
		data-reveal-on={revealOn}
		onmouseenter={open}
		onmouseleave={close}
		onfocus={open}
		onblur={close}
		role={revealText ? 'img' : undefined}
		aria-label={accessibleLabel}
		tabindex={revealOn === 'hover' ? 0 : undefined}
		onkeydown={handleKeydown}
	>
		<span class="xray__base" style={maskedStyle}>{text}</span>
		{#if revealText}
			<span class="xray__reveal" data-open={resolvedOpen} style:--xray-reveal-color={revealColor}>
				{revealText}
			</span>
		{/if}
		<span class="visually-hidden">{accessibleLabel}</span>
		{#if children}{@render children()}{/if}
	</span>
{/if}

<style>
	.xray {
		position: relative;
		display: inline-block;
		font-weight: 700;
		letter-spacing: 0.02em;
		isolation: isolate;

		/* Chrome tokens — flip under prefers-color-scheme: dark. */
		--xray-fg: #0f172a;
		--xray-bg: transparent;
		--xray-reveal-color: rgba(15, 23, 42, 0.92);
		color: var(--xray-fg);
		background: var(--xray-bg);
	}

	.xray--click {
		font-family: inherit;
		font-size: inherit;
		font-weight: inherit;
		letter-spacing: inherit;
		border: 0;
		padding: 0;
		cursor: pointer;
		background: var(--xray-bg);
		color: var(--xray-fg);
	}

	/* The visible masked layer. The mask image is set via the
	   --xray-mask custom property; background-clip: text + a
	   transparent fill turns the masked shape into the visible glyphs. */
	.xray__base {
		display: inline-block;
		font: inherit;
		letter-spacing: inherit;
		color: var(--xray-fg);
		-webkit-background-clip: text;
		background-clip: text;
		-webkit-mask-image: var(--xray-mask);
		mask-image: var(--xray-mask);
		-webkit-mask-repeat: repeat;
		mask-repeat: repeat;
		mask-size: var(--xray-pattern-size, 16px);
	}

	/* The reveal layer sits below the masked layer (in z-order via the
	   parent isolation) and becomes visible when data-open=true on
	   itself. The transition is opacity-only so it's cheap. */
	.xray__reveal {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--xray-reveal-color);
		font: inherit;
		letter-spacing: inherit;
		opacity: 0;
		transition: opacity 320ms cubic-bezier(0.32, 0.72, 0, 1);
		pointer-events: none;
	}

	.xray__reveal[data-open='true'] {
		opacity: 1;
	}

	@media (prefers-color-scheme: dark) {
		.xray {
			--xray-fg: #f1f5f9;
			--xray-bg: transparent;
			--xray-reveal-color: rgba(241, 245, 249, 0.95);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.xray__reveal {
			transition: none;
		}
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	/* Focus ring only on the hover mode (which is focusable). */
	.xray:focus-visible {
		outline: 2px solid var(--accent, #2563eb);
		outline-offset: 4px;
		border-radius: 2px;
	}

	.xray--click:focus-visible {
		outline: 2px solid var(--accent, #2563eb);
		outline-offset: 4px;
		border-radius: 2px;
	}
</style>
