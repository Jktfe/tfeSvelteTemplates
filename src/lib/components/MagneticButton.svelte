<!--
  MagneticButton — pulls a button towards the pointer as it gets near, or
  pushes it away.

  Wrap it round a button or a link, which works as it did before. It's only for
  a mouse or a pen: a finger isn't there until it has already tapped. With less
  motion, nothing moves.

  No dependencies beyond Svelte 5.
  Start with:
    <MagneticButton><button>Pick me!</button></MagneticButton>
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface MagneticButtonProps {
		/** The button or link to move. */
		children: Snippet;
		/** How far it follows the pointer: 0.5 is half-way. Below 0, it backs away instead. */
		pull?: number;
		/** How near the pointer has to be before it notices, in pixels. */
		reach?: number;
	}
</script>

<script lang="ts">
	let { children, pull = 0.5, reach = 100 }: MagneticButtonProps = $props();

	let home: HTMLElement;
	let x = $state(0);
	let y = $state(0);

	function follow(event: PointerEvent) {
		if (event.pointerType === 'touch') return;
		// Measure where it lives, and not where it has moved to, or it would chase itself.
		const { left, top, width, height } = home.getBoundingClientRect();
		const across = event.clientX - left - width / 2;
		const down = event.clientY - top - height / 2;
		// How far the pointer is from the nearest edge. Inside the button, that's 0.
		const gap = Math.hypot(Math.max(0, Math.abs(across) - width / 2), Math.max(0, Math.abs(down) - height / 2));
		// Full strength on the button, fading to nothing at the end of its reach.
		const strength = pull * Math.max(0, 1 - gap / reach);
		x = across * strength;
		y = down * strength;
	}

	function letGo() {
		x = y = 0;
	}
</script>

<!-- The whole page, so it notices the pointer before it arrives, without covering anything nearby. -->
<svelte:window onpointermove={follow} />
<svelte:body onpointerleave={letGo} />

<span class="home" bind:this={home}>
	<span class={{ moving: x || y }} style:--x="{x}px" style:--y="{y}px">{@render children()}</span>
</span>

<style>
	span {
		display: inline-block;
	}

	@media (prefers-reduced-motion: no-preference) {
		.home > span {
			transform: translate(var(--x), var(--y));
			/* When you leave, it springs back and goes a little too far. */
			transition: transform 0.6s cubic-bezier(0.3, 2, 0.5, 1);
		}
		.home > .moving {
			transition: transform 0.15s ease-out;
		}
	}
</style>
