<!--
  Wobble — things that wobble when you scroll. Fling the page and they lean
  over, then rock back and forth until they're still.

  It works in anything that scrolls, not just the page. With less motion, or
  without JavaScript, it stands perfectly still.

  No dependencies beyond Svelte 5.
  Start with:
    <Wobble>A very tall pile of books</Wobble>
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	export interface WobbleProps extends HTMLAttributes<HTMLDivElement> {
		children: Snippet;
		/** How far the top leans over in a fast scroll, in pixels. It's never more than half the height. */
		amount?: number;
	}
</script>

<script lang="ts">
	import { onDestroy } from 'svelte';

	let { children, amount = 100, ...rest }: WobbleProps = $props();

	let stack: HTMLElement;
	/** How far over the top is now, in pixels. Less than 0 is to the left. */
	let lean = $state(0);
	/** How fast it's leaning over, in pixels a second. */
	let speed = 0;
	let height = $state(1);

	let frame = 0;
	let before = 0;
	let wasAt = 0;

	/** Where it is on the screen. This changes whatever is scrolling: the page, or a box it's in. */
	const place = () => stack.getBoundingClientRect().top;

	function start() {
		if (frame || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		before = performance.now();
		frame = requestAnimationFrame(wobble);
	}

	function wobble(now: number) {
		const seconds = Math.min(Math.max(now - before, 1) / 1000, 0.05); // A slow frame shouldn't send it flying.
		before = now;
		const at = place();
		const scroll = (wasAt - at) / seconds;
		wasAt = at;

		// Pretend there's a spring at the bottom. Scrolling pushes the top over, the spring pulls it back, and it slows down a bit each time.
		const push = Math.min(1, Math.max(-1, scroll / 800)) * Math.min(amount, height / 2);
		speed += ((push - lean) * 200 - speed * 5) * seconds;
		lean += speed * seconds;

		const still = !scroll && Math.abs(lean) < 0.2 && Math.abs(speed) < 2;
		if (still) lean = speed = 0;
		frame = still ? 0 : requestAnimationFrame(wobble);
	}

	$effect(() => {
		wasAt = place();
	});
	onDestroy(() => frame && cancelAnimationFrame(frame));
</script>

<!-- "capture" lets it hear about boxes that scroll, as well as the page. -->
<svelte:window onscrollcapture={start} />

<div {...rest} bind:this={stack} bind:offsetHeight={height}>
	<div class="leaning" style:transform={lean ? `skewX(${Math.atan(-lean / height)}rad)` : undefined}>
		{@render children()}
	</div>
</div>

<style>
	/* The bottom stays put. */
	.leaning {
		transform-origin: bottom;
	}
</style>
