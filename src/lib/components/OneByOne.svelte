<!--
  OneByOne — whatever you put inside comes into focus one thing after another, as
  soon as the page opens. It's for the top of a page: a title, a line, then a button.

  For things further down, use ScrollReveal, which waits until you scroll to them.
  It's all CSS, so it starts before any JavaScript has loaded. With less motion,
  everything is simply there.

  No dependencies beyond Svelte 5.
  Start with <OneByOne><h1>Hello</h1><p>Welcome in.</p></OneByOne>.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface OneByOneProps {
		children: Snippet;
		/** Seconds between one thing starting and the next. */
		gap?: number;
		/** Seconds to wait before the first. */
		delay?: number;
		/** Classes for the box round everything, such as your grid. */
		class?: string;
	}
</script>

<script lang="ts">
	let { children, gap = 0.18, delay = 0, class: className }: OneByOneProps = $props();
</script>

<div class={['one-by-one', className]} style:--gap="{gap}s" style:--delay="{delay}s">
	{@render children()}
</div>

<style>
	@media screen and (prefers-reduced-motion: no-preference) {
		/* "backwards" hides each one until its turn, and leaves nothing behind afterwards. */
		.one-by-one > :global(*) {
			animation: one-by-one 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) backwards;
			animation-delay: calc(var(--delay) + var(--gap) * var(--turn, 11));
		}

		/* Whose turn is it? After the twelfth, the rest come in together. */
		.one-by-one > :global(:nth-child(1)) { --turn: 0; }
		.one-by-one > :global(:nth-child(2)) { --turn: 1; }
		.one-by-one > :global(:nth-child(3)) { --turn: 2; }
		.one-by-one > :global(:nth-child(4)) { --turn: 3; }
		.one-by-one > :global(:nth-child(5)) { --turn: 4; }
		.one-by-one > :global(:nth-child(6)) { --turn: 5; }
		.one-by-one > :global(:nth-child(7)) { --turn: 6; }
		.one-by-one > :global(:nth-child(8)) { --turn: 7; }
		.one-by-one > :global(:nth-child(9)) { --turn: 8; }
		.one-by-one > :global(:nth-child(10)) { --turn: 9; }
		.one-by-one > :global(:nth-child(11)) { --turn: 10; }
	}

	/* There's no "to", so everything ends exactly as you styled it. */
	@keyframes one-by-one {
		from {
			opacity: 0;
			filter: blur(8px);
			translate: var(--one-by-one-from, 0 1.5rem);
		}
	}
</style>
