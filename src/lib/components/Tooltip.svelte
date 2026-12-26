<!--
  Tooltip — a short hint that appears when you hover over or Tab to something.
  Use it to add detail to a button or link. Never hide anything essential in it.

  The browser does the hard parts:
  - popover lifts the tip above everything, so no parent can cut it off
  - CSS anchor positioning puts it beside the trigger and flips it at screen edges
  - CSS transitions handle the delays, so there are no timers
  Older browsers show the tip above the trigger, or at the bottom of the screen.

  No dependencies beyond Svelte 5.
  Start with <Tooltip text="Save your changes"><button>Save</button></Tooltip>.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export type TooltipPlacement = 'top' | 'right' | 'bottom' | 'left';

	export interface TooltipProps {
		/** The hint, as plain text. */
		text?: string;
		/** The hint as markup. Used instead of `text`. */
		tip?: Snippet;
		/** Preferred side. The tip flips if there is no room there. */
		placement?: TooltipPlacement;
		/** Wait before showing, in milliseconds. */
		showDelay?: number;
		/** Wait before hiding, in milliseconds. */
		hideDelay?: number;
		id?: string;
		class?: string;
		/** The button, link or field the hint describes. */
		children?: Snippet;
	}
</script>

<script lang="ts">
	let {
		text = '',
		tip,
		placement = 'top',
		showDelay = 200,
		hideDelay = 0,
		id,
		class: className,
		children
	}: TooltipProps = $props();

	const uid = $props.id();
	const tipId = $derived(id ?? `tooltip-${uid}`);
	// Links this tip to this trigger, however many tooltips are on the page.
	const anchor = `--tooltip-${uid}`;

	// The tip stays open while either one is true.
	let hovered = $state(false);
	let focused = $state(false);
	const open = $derived(hovered || focused);

	function dismiss(event: KeyboardEvent) {
		if (event.key === 'Escape') hovered = focused = false;
	}

	let tipElement: HTMLElement;
	// Older browsers have no popovers. There, the "open" class does the work alone.
	$effect(() => {
		if (open) tipElement.togglePopover?.(true);
		else closeAfterFade();
	});

	// The popover closes only once the fade has finished. Closing it sooner would
	// make the tip jump, because the browser stops placing it beside the trigger.
	function closeAfterFade() {
		const fading = tipElement.getAnimations?.().length;
		if (!open && !fading) tipElement.togglePopover?.(false);
	}

	// Screen readers read the hint from the element that has focus, so the
	// button itself needs the link, not the span we wrap around it.
	function describeTrigger(wrapper: HTMLElement) {
		const trigger = wrapper.querySelector('a[href], button, input, select, textarea, summary, [tabindex]');
		if (!trigger) return;
		const existing = trigger.getAttribute('aria-describedby');
		trigger.setAttribute('aria-describedby', existing ? `${existing} ${tipId}` : tipId);
		return () => {
			if (existing) trigger.setAttribute('aria-describedby', existing);
			else trigger.removeAttribute('aria-describedby');
		};
	}
</script>

<!-- On the window, because a hovered tip must close even when focus is elsewhere. -->
<svelte:window onkeydown={dismiss} />

<!-- role="presentation": the wrapper only tracks hover for the bubble; the trigger inside keeps its own role and focus handling. -->
<span
	class={['tfe-tooltip', className]}
	style:anchor-name={anchor}
	role="presentation"
	onpointerenter={() => (hovered = true)}
	onpointerleave={() => (hovered = false)}
	onfocusin={(event) => (focused = (event.target as Element).matches(':focus-visible'))}
	onfocusout={() => (focused = false)}
	{@attach describeTrigger}
>
	{@render children?.()}
	<span
		bind:this={tipElement}
		id={tipId}
		class={['tip', { open }]}
		role="tooltip"
		popover="manual"
		ontransitionend={closeAfterFade}
		style:position-anchor={anchor}
		style:position-area={placement}
		style:--show-delay={`${showDelay}ms`}
		style:--hide-delay={`${hideDelay}ms`}
	>
		<span class="bubble">
			{#if tip}{@render tip()}{:else}{text}{/if}
		</span>
	</span>
</span>

<style>
	.tfe-tooltip {
		position: relative;
		display: inline-block;
	}

	.tip {
		/* Browsers without popovers: sit above the trigger. */
		position: absolute;
		inset: auto auto 100% 50%;
		translate: -50%;
		width: max-content;
		margin: 0;
		border: 0;
		/* The gap is part of the tip, so the pointer can cross it to reach the text. */
		padding: 8px;
		background: none;
		overflow: visible;

		opacity: 0;
		visibility: hidden;
		transition:
			opacity 120ms var(--hide-delay),
			visibility 120ms var(--hide-delay);
	}

	.tip.open {
		opacity: 1;
		visibility: visible;
		transition:
			opacity 120ms var(--show-delay),
			visibility 120ms var(--show-delay);
	}

	/* Where the fade starts from each time the tip opens. */
	@starting-style {
		.tip.open {
			opacity: 0;
			visibility: hidden;
		}
	}

	/* Popovers but no anchor positioning: a caption at the bottom of the screen. */
	@supports selector(:popover-open) {
		.tip {
			position: fixed;
			inset: auto 0 1rem;
			translate: none;
			margin: 0 auto;
		}
	}

	/* Both: beside the trigger, on whichever side has room. */
	@supports (position-area: top) {
		.tip {
			inset: auto;
			margin: 0;
			position-try-fallbacks: flip-block, flip-inline;
		}
	}

	.bubble {
		color-scheme: light dark;
		display: block;
		width: fit-content;
		max-width: 240px;
		margin-inline: auto;
		padding: 0.5rem 0.75rem;
		border-radius: 6px;
		/* Dark on light pages and light on dark ones, so it always stands out. */
		background: var(--tooltip-bg, light-dark(#111827, #f9fafb));
		color: var(--tooltip-fg, light-dark(#f9fafb, #111827));
		box-shadow: var(--tooltip-shadow, 0 4px 12px #0004);
		font-size: 0.8125rem;
		line-height: 1.4;
		overflow-wrap: anywhere;
	}

	:global([data-theme='light']) .bubble { color-scheme: light; }
	:global([data-theme='dark']) .bubble { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .bubble { color-scheme: light; }

	@media (prefers-reduced-motion: reduce) {
		.tip,
		.tip.open {
			transition-duration: 0s;
		}
	}
</style>
