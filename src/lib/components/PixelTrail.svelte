<!--
  PixelTrail — the mouse leaves a trail that fades away: square pixels, or a glowing comet.

  Wrap it round anything. Your links, buttons and words work as they did before.
  It draws nothing until somebody moves, and nothing at all with less motion.

  No dependencies beyond Svelte 5.
  Start with:
    <PixelTrail comet><section>…</section></PixelTrail>
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface PixelTrailProps {
		/** What people move across. */
		children: Snippet;
		/** A soft, glowing tail instead of square pixels. */
		comet?: boolean;
		/** Any CSS colours. The trail goes through them in turn. */
		colors?: string[];
		/** How big each mark is, in pixels. */
		size?: number;
		/** The most marks there can be at once. More makes a longer tail. */
		length?: number;
	}

	interface Mark {
		x: number;
		y: number;
		color: string;
		/** Which way a comet's spark drifts off: anything from -1 to 1. */
		drift: number[];
	}
</script>

<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';

	let {
		children,
		comet = false,
		colors = ['#d9b45b', '#c1963f', '#a87b2d'],
		size = comet ? 30 : 10,
		length = 80
	}: PixelTrailProps = $props();

	let marks = $state.raw<Mark[]>([]);
	/** Where the hand was when it last left a mark. */
	let last: { x: number; y: number } | undefined;
	let made = 0;

	// A comet's marks overlap, so they look like one tail. Pixels have gaps between them.
	const gap = $derived(Math.max(2, comet ? size / 6 : size * 1.4));

	function draw(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (prefersReducedMotion.current) return;
		const hand = { x: event.clientX, y: event.clientY };
		const from = last ?? hand;
		// A fast hand jumps a long way between moves, so fill in the marks it skipped.
		// Not far enough for one yet? Then wait. That also ignores Safari's pretend moves, when only the page scrolled.
		const steps = Math.floor(Math.hypot(hand.x - from.x, hand.y - from.y) / gap);
		if (last && steps === 0) return;
		last = hand;

		const box = event.currentTarget.getBoundingClientRect();
		const added = Array.from({ length: steps }, (_, i) => ({
			x: from.x + ((hand.x - from.x) * (i + 1)) / steps - box.left,
			y: from.y + ((hand.y - from.y) * (i + 1)) / steps - box.top,
			color: colors[made++ % colors.length],
			drift: [Math.random() * 2 - 1, Math.random() * 2 - 1]
		}));
		marks = [...marks, ...added].slice(-Math.max(1, length));
	}
</script>

<!-- This only watches the pointer. The keyboard works on whatever is inside. -->
<div class="pixel-trail" role="presentation" onpointermove={draw} onpointerleave={() => (last = undefined)}>
	{@render children()}
	<div class={['trail', { comet }]} aria-hidden="true" style:--size="{size}px">
		{#each marks as mark (mark)}
			<span
				style:left="{mark.x}px"
				style:top="{mark.y}px"
				style:--color={mark.color}
				style:--across={mark.drift[0]}
				style:--down={mark.drift[1]}
				onanimationend={() => (marks = marks.filter((other) => other !== mark))}
			></span>
		{/each}
	</div>
</div>

<style>
	.pixel-trail {
		position: relative;
		isolation: isolate;
		touch-action: pan-y pinch-zoom; /* A finger still scrolls up and down, and going sideways draws. */
	}

	/* On top of what's inside, so its background can't hide the trail. Presses go straight through. */
	.trail {
		position: absolute;
		inset: 0;
		z-index: 1;
		overflow: hidden;
		pointer-events: none;
		forced-color-adjust: none; /* High-contrast mode would turn the pixels into blank squares. */
	}

	span {
		position: absolute;
		width: var(--size);
		height: var(--size);
		margin: calc(var(--size) / -2);
		background: var(--color);
		animation: fade 0.7s ease-in both;
	}

	.comet span {
		border-radius: 50%;
		background: radial-gradient(closest-side, var(--color) 30%, transparent);
		mix-blend-mode: screen; /* Where sparks overlap, they get brighter. */
		animation: scatter 0.9s ease-out both;
	}

	@keyframes fade {
		to {
			transform: translateY(0.4rem) scale(0.15);
			opacity: 0;
		}
	}
	/* Each spark wanders off its own way, and they all sink a little. */
	@keyframes scatter {
		from {
			transform: scale(calc(0.75 + var(--across) * 0.25)); /* No two quite the same size. */
		}
		to {
			transform: translate(calc(var(--across) * var(--size)), calc((var(--down) + 0.6) * var(--size))) scale(0.1);
			opacity: 0;
		}
	}
</style>
