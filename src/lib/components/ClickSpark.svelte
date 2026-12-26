<!--
  ClickSpark — sparks fly from wherever you click.

  Wrap it round a button, a link or a picture. It doesn't change your layout,
  and whatever is inside works as it did before. With less motion, nothing flies.

  No dependencies beyond Svelte 5.
  Start with:
    <ClickSpark><button>Click me</button></ClickSpark>
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface ClickSparkProps {
		/** What people click. */
		children: Snippet;
		color?: string;
		shape?: 'line' | 'dot' | 'plus' | 'star';
		/** How many sparks fly each time. */
		count?: number;
		/** How far they fly, in pixels. */
		distance?: number;
	}
</script>

<script lang="ts">
	let { children, color = '#f59e0b', shape = 'line', count = 10, distance = 80 }: ClickSparkProps = $props();

	// Each burst is separate, so you can click as fast as you like.
	let bursts = $state.raw<{ x: number; y: number }[]>([]);

	function spark(event: MouseEvent) {
		let { clientX: x, clientY: y } = event;
		// Pressing Enter counts as a click too, but it has no position, so use the middle.
		if (event.detail === 0) {
			const box = (event.target as Element).getBoundingClientRect();
			x = box.x + box.width / 2;
			y = box.y + box.height / 2;
		}
		const burst = { x, y };
		bursts = [...bursts, burst];
		setTimeout(() => (bursts = bursts.filter((other) => other !== burst)), 600);
	}
</script>

<!-- This only watches for clicks. The keyboard works on whatever is inside. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<span class="wrapper" onclick={spark}>
	{@render children()}
	{#each bursts as burst (burst)}
		<!-- A popover sits on top of everything, so nothing can cut the sparks off. -->
		<span
			class="burst"
			popover="manual"
			aria-hidden="true"
			style:left="{burst.x}px"
			style:top="{burst.y}px"
			style:color
			style:--distance="{distance}px"
			{@attach (layer) => layer.showPopover?.()}
		>
			{#each { length: count }, i}
				<span class="spark {shape}" style:--angle="{(i / count) * 360}deg"></span>
			{/each}
		</span>
	{/each}
</span>

<style>
	.wrapper {
		display: contents;
	}

	.burst {
		position: fixed;
		inset: auto;
		z-index: 9999; /* For older browsers, which don't have popovers. */
		width: 0;
		height: 0;
		padding: 0;
		border: 0;
		overflow: visible;
		pointer-events: none;
	}

	/* Each spark turns to face its own way, and then flies straight ahead. */
	.spark {
		position: absolute;
		width: 1.25rem;
		height: 1.25rem;
		margin: -0.625rem;
		background: currentColor;
		animation: fly 0.6s cubic-bezier(0.2, 0.7, 0.4, 1) both;
	}
	/* Every other spark is smaller and lands closer, so it looks less like a clock. */
	.spark:nth-child(even) {
		--size: 0.6;
	}

	.line {
		width: 2rem;
		height: 0.4rem;
		margin: -0.2rem -1rem;
		border-radius: 1rem;
	}
	.dot {
		border-radius: 50%;
	}
	.plus {
		clip-path: polygon(38% 0, 62% 0, 62% 38%, 100% 38%, 100% 62%, 62% 62%, 62% 100%, 38% 100%, 38% 62%, 0 62%, 0 38%, 38% 38%);
	}
	.star {
		clip-path: polygon(50% 0, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%);
	}

	@keyframes fly {
		from {
			transform: rotate(var(--angle)) scale(var(--size, 1));
		}
		60% {
			opacity: 1;
		}
		to {
			transform: rotate(var(--angle)) translateX(calc(var(--distance) * var(--size, 1))) scale(0.2);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.burst {
			display: none;
		}
	}
</style>
