<!--
  ScrollReveal — fades and slides its children into place as you scroll to them.
  Use it for a list of cards, steps or pictures that deserves a little drama.

  It is all CSS. animation-timeline: view() ties each child's animation to its
  own position on screen, so scrolling back up plays it in reverse.
  Browsers without that feature, and people who prefer reduced motion,
  simply see the content.

  No dependencies beyond Svelte 5.
  Start with <ScrollReveal><p>One</p><p>Two</p></ScrollReveal>.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export type RevealDirection = 'up' | 'down' | 'left' | 'right' | 'scale' | 'rotate';

	export interface ScrollRevealProps {
		/** The way each child moves as it arrives. */
		direction?: RevealDirection;
		/** How far it travels, in pixels. Not used by `scale` or `rotate`. */
		distance?: number;
		/** How much later each neighbour starts, from 0 (together) to 30. */
		stagger?: number;
		/** Classes for the wrapper, such as your grid. */
		class?: string;
		children?: Snippet;
	}
</script>

<script lang="ts">
	let {
		direction = 'up',
		distance = 48,
		stagger = 15,
		class: className,
		children
	}: ScrollRevealProps = $props();

	// Above 30, the fourth neighbour would start too late to finish on screen.
	const safeStagger = $derived(Math.min(30, Math.max(0, stagger)));
</script>

<div
	class={['scroll-reveal', direction, className]}
	style:--distance={`${distance}px`}
	style:--stagger={`${safeStagger}%`}
>
	{@render children?.()}
</div>

<style>
	/* Where each child starts from. It always ends in its normal place. */
	.up { --move: 0 var(--distance); }
	.down { --move: 0 calc(var(--distance) * -1); }
	.left { --move: var(--distance) 0; }
	.right { --move: calc(var(--distance) * -1) 0; }
	.scale { --size: 0.8; }
	.rotate { --turn: 8deg; }

	@supports (animation-timeline: view()) {
		@media (prefers-reduced-motion: no-preference) {
			.scroll-reveal > :global(*) {
				animation: reveal ease-out both;
				animation-timeline: view();
				/* "entry" runs from the first pixel on screen to the last. Finishing at
				   100% means anything fully on screen is always fully visible. */
				animation-range: entry calc(var(--stagger) * var(--turn-order, 0)) entry 100%;
			}

			/* Neighbours start one after another, in repeating groups of four. */
			.scroll-reveal > :global(:nth-child(4n + 2)) { --turn-order: 1; }
			.scroll-reveal > :global(:nth-child(4n + 3)) { --turn-order: 2; }
			.scroll-reveal > :global(:nth-child(4n + 4)) { --turn-order: 3; }
		}
	}

	@keyframes reveal {
		from {
			opacity: 0;
			translate: var(--move, 0 0);
			scale: var(--size, 1);
			rotate: var(--turn, 0deg);
		}
	}
</style>
