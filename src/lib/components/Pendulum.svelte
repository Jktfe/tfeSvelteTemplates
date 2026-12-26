<!--
  Pendulum — hangs something from a rope, so it can swing.
  It swings when it first scrolls into view, and when you brush past it.

  To swing it yourself, use bind:this and call swing(). It stays still for
  people who prefer less motion.

  No dependencies beyond Svelte 5.
  Start with <Pendulum><p>Open</p></Pendulum>.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface PendulumProps {
		/** What hangs from the rope. */
		children: Snippet;
		/** How far one push swings it, in degrees. */
		angle?: number;
		/** How long the rope is, in pixels. Longer ropes swing more slowly. */
		rope?: number;
	}

	/** How long it takes to settle, in milliseconds. */
	const SETTLE_TIME = 5000;

	/** Where it is at each moment of one push, from the start to when it settles. */
	export function path(angle: number, height: number) {
		// As with a real one, four times as long means half as many swings. Always 1 to 12.
		const swings = Math.min(12, Math.max(1, Math.round(60 / Math.sqrt(height))));
		return Array.from({ length: 121 }, (_, i) => {
			const time = i / 120; // From 0 to 1.
			const fade = (1 - time) ** 2; // Each swing is smaller than the last.
			return angle * fade * Math.sin(time * swings * 2 * Math.PI);
		});
	}
</script>

<script lang="ts">
	let { children, angle = 12, rope = 40 }: PendulumProps = $props();

	let hanging: HTMLElement;

	/** Gives it a push. Use swing(-1) to push it the other way. */
	export function swing(direction = 1) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		if (hanging.getAnimations().length > 2) return; // Don't let it go over the top.
		const degrees = path(-angle * direction, hanging.offsetHeight);
		hanging.animate(
			{ transform: degrees.map((degree) => `rotate(${degree}deg)`) },
			{ duration: SETTLE_TIME, composite: 'add' } // Adds to a swing that's already going.
		);
	}

	function brushPast(event: PointerEvent & { currentTarget: Element }) {
		const box = event.currentTarget.getBoundingClientRect();
		// Push it the way the pointer is going.
		swing(event.clientX < box.x + box.width / 2 ? 1 : -1);
	}

	$effect(() => {
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return;
				swing();
				observer.disconnect(); // Only the first time.
			},
			{ threshold: 0.5 }
		);
		observer.observe(hanging);
		return () => observer.disconnect();
	});
</script>

<div class="pendulum" role="presentation" onpointerenter={brushPast}>
	<div bind:this={hanging} class="hanging">
		<div class="rope" style:height="{rope}px"></div>
		{@render children()}
	</div>
</div>

<style>
	.pendulum {
		display: inline-block;
		max-width: 100%;
		vertical-align: top; /* Ropes of different lengths all hang from the same height. */
	}

	.hanging {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: center;
		transform-origin: top; /* It turns about the top of the rope. */
	}

	.rope {
		width: 2px;
		background: currentColor;
	}
</style>
