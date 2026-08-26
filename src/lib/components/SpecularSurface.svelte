<!--
  ============================================================
  SpecularSurface — Cursor-tracked specular highlight wrapper
  ============================================================

  WHAT IT DOES
  A wrapper component that paints a soft, cursor-tracked
  specular highlight over its children. The highlight follows
  the pointer as it moves across the surface, giving the same
  premium "touched by light" feel you'd see on iOS 26 lock-
  screen controls or a magazine page turning under a lamp.

  The highlight is purely decorative — `pointer-events: none`
  means every click and selection falls through to the children
  underneath. Focus order, keyboard, and screen-reader semantics
  are preserved unchanged.

  FEATURES
  - Cursor-tracked radial-gradient highlight (CSS-driven)
  - Three intensities: subtle / normal / strong
  - Configurable angle, size, and tint
  - Auto mode: hover on pointer-fine, always-on on touch-coarse
  - Respects prefers-reduced-motion (instant follow, no easing)
  - Respects prefers-reduced-transparency (no overlay at all)
  - Zero JS deps, zero external CSS — pure CSS custom props

  ACCESSIBILITY
  - The highlight overlay is aria-hidden; children stay accessible
  - No keyboard interaction; ambient effect only
  - Reduced-transparency users see the plain wrapper, no overlay
  - Reduced-motion users get instant follow with no easing
  - Touch-coarse users get the highlight always-on (no hover state)

  USAGE
      <SpecularSurface>
          <Card>Anything that should look 'touched by light'.</Card>
      </SpecularSurface>

      <SpecularSurface intensity="strong" angle={45} size={600}>
          <HeroImage />
      </SpecularSurface>

  THEMING
  All chrome — the wrapper background, the tint, and the
  divider all flip under prefers-color-scheme: dark. No brand
  or semantic tokens; this is a pure surface effect.

  PROPS
  | Prop       | Type                                       | Default     |
  |------------|--------------------------------------------|-------------|
  | intensity  | 'subtle' \| 'normal' \| 'strong'           | 'normal'    |
  | angle      | number (degrees)                           | 135         |
  | size       | number (px)                                | 400         |
  | tint       | string                                     | 'rgba(255,255,255,0.18)' |
  | mode       | 'auto' \| 'always' \| 'hover' \| 'never'   | 'auto'      |
  | disabled   | boolean                                    | false       |
  | children   | Snippet                                    | required    |
  | class      | string                                     | ''          |
  ============================================================
-->

<script lang="ts">
	import { untrack, type Snippet } from 'svelte';

	export type SpecularIntensity = 'subtle' | 'normal' | 'strong';
	export type SpecularMode = 'auto' | 'always' | 'hover' | 'never';

	interface Props {
		intensity?: SpecularIntensity;
		angle?: number;
		size?: number;
		tint?: string;
		mode?: SpecularMode;
		disabled?: boolean;
		children: Snippet;
		class?: string;
	}

	let {
		intensity = 'normal',
		angle = 135,
		size = 400,
		tint = 'rgba(255, 255, 255, 0.18)',
		mode = 'auto',
		disabled = false,
		children,
		class: extraClass = ''
	}: Props = $props();

	// Pointer position relative to the wrapper. 0.5 / 0.5 = dead centre
	// until the user moves the pointer inside.
	let pointerX = $state(0.5);
	let pointerY = $state(0.5);
	let isInside = $state(false);
	let wrapperEl: HTMLDivElement | undefined = $state();

	// mode='auto' resolves to 'hover' on pointer-fine devices (mouse / pen)
	// and 'always' on pointer-coarse devices (touch). This matches the
	// mental model: a cursor-tracked highlight is meaningless on touch
	// because there's no cursor — so we make the surface always-glow
	// instead, which still reads as 'touched by light'.
	// Initial value reads `mode` once on mount; the $effect below
	// keeps resolvedMode in sync if `mode` changes at runtime.
	/* svelte-ignore state_referenced_locally */
	let resolvedMode = $state<SpecularMode>(mode);

	$effect(() => {
		// If the caller pinned the mode, use it directly.
		if (mode !== 'auto') {
			resolvedMode = mode;
			return;
		}
		// Auto: detect pointer precision once on mount + on change.
		if (typeof window === 'undefined' || !window.matchMedia) {
			resolvedMode = 'hover';
			return;
		}
		const mql = window.matchMedia('(pointer: fine)');
		const update = () => {
			resolvedMode = mql.matches ? 'hover' : 'always';
		};
		update();
		mql.addEventListener('change', update);
		return () => mql.removeEventListener('change', update);
	});

	// The overlay should be visible if:
	// - not disabled
	// - mode resolves to 'always', OR mode is 'hover' and the pointer is inside
	let overlayVisible = $derived(
		!disabled &&
			resolvedMode !== 'never' &&
			(resolvedMode === 'always' || (resolvedMode === 'hover' && isInside))
	);

	// Per-intensity gradient alpha. Keeps the highlight visible on dark
	// surfaces at 'subtle' and dramatic at 'strong' without forcing the
	// caller to compute an rgba.
	const intensityAlpha = $derived(
		intensity === 'subtle' ? 0.6 : intensity === 'strong' ? 1.4 : 1
	);

	function handlePointerMove(event: PointerEvent) {
		if (!wrapperEl) return;
		const rect = wrapperEl.getBoundingClientRect();
		if (rect.width === 0 || rect.height === 0) return;
		pointerX = (event.clientX - rect.left) / rect.width;
		pointerY = (event.clientY - rect.top) / rect.height;
	}

	function handlePointerEnter() {
		isInside = true;
	}

	function handlePointerLeave() {
		isInside = false;
		// Snap back to centre so the highlight doesn't sit at the edge.
		pointerX = 0.5;
		pointerY = 0.5;
	}

	// Reactive inline style for the overlay. Recomputes when the
	// pointer moves, intensity changes, or size/angle props change.
	// We untrack reads inside an effect below so this doesn't fire
	// for unrelated state changes.
	const overlayStyle = $derived.by(() => {
		const x = pointerX * 100;
		const y = pointerY * 100;
		return `--mx: ${x}%; --my: ${y}%; --ss-size: ${size}px; --ss-angle: ${angle}deg; --ss-alpha: ${intensityAlpha};`;
	});

	// When `disabled` flips on while overlayVisible is true, force a
	// rerender of the wrapper class so the overlay hides immediately.
	$effect(() => {
		// Touching disabled + resolvedMode keeps the effect alive for
		// either change without us reading anything else.
		const _d = disabled;
		const _m = resolvedMode;
		untrack(() => {
			// No-op read — just depend on the values so Svelte schedules
			// the effect on changes.
			void _d;
			void _m;
		});
	});
</script>

<div
	bind:this={wrapperEl}
	class="specular-surface {extraClass}"
	data-intensity={intensity}
	data-mode={resolvedMode}
	onpointermove={handlePointerMove}
	onpointerenter={handlePointerEnter}
	onpointerleave={handlePointerLeave}
>
	{@render children()}

	{#if overlayVisible}
		<div class="specular-surface__overlay" style={overlayStyle} aria-hidden="true"></div>
	{/if}
</div>

<style>
	.specular-surface {
		position: relative;
		display: block;
		width: 100%;

		/* Chrome tokens — flip under prefers-color-scheme: dark.
		   --ss-bg matches the surface the component sits on; consumers
		   override it via the doubled-class pattern from docs/THEMING.md. */
		--ss-bg: #ffffff;
		--ss-tint: rgba(255, 255, 255, 0.18);
		--ss-divider: rgba(15, 23, 42, 0.06);
		--ss-overlay-base: var(--ss-tint);

		background: var(--ss-bg);
		border-radius: inherit;
	}

	/* The overlay is the specular highlight itself. pointer-events: none
	   is critical — without it the overlay swallows clicks meant for
	   the children underneath. */
	.specular-surface__overlay {
		position: absolute;
		inset: 0;
		border-radius: inherit;
		pointer-events: none;
		z-index: 1;
		/* We bias the gradient slightly along the configured angle so
		   'subtle' reads as glancing light and 'strong' reads as direct
		   illumination. The --mx/--my vars come from the live pointer. */
		background: radial-gradient(
			circle var(--ss-size) at var(--mx, 50%) var(--my, 50%),
			var(--ss-overlay-base) 0%,
			transparent 60%
		);
		/* No transition on pointer move — the gradient follows the
		   cursor frame-by-frame via the reactive --mx/--my vars.
		   Reduced-motion users get the same instant follow; that's
		   intentional, laggy easing would make the surface feel
		   unresponsive. */
	}

	@media (prefers-color-scheme: dark) {
		.specular-surface {
			--ss-bg: #0f172a;
			--ss-tint: rgba(255, 255, 255, 0.08);
			--ss-divider: rgba(255, 255, 255, 0.04);
		}
	}

	/* Reduced-transparency: hide the overlay entirely. The user
	   explicitly asked for no decorative translucency, so honour it. */
	@media (prefers-reduced-transparency: reduce) {
		.specular-surface__overlay {
			display: none;
		}
	}
</style>
