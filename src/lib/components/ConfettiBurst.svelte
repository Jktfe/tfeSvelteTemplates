<!--
  ConfettiBurst — throws confetti when something deserves it.

  Put one on the page, and call fire() whenever you like. Give it a button, and
  the confetti bursts from there. Give it some words or emoji too, and it throws those.

  It's decoration, so say what happened in words as well. With less motion,
  nothing flies.

  No dependencies beyond Svelte 5.
  Start with:
    <ConfettiBurst bind:this={confetti} />
    <button onclick={(event) => confetti.fire(event.currentTarget)}>Hooray</button>
-->
<script lang="ts" module>
	export interface ConfettiBurstProps {
		/** How many pieces to throw each time. */
		count?: number;
		/** The colours of the paper. */
		colors?: string[];
	}
</script>

<script lang="ts">
	let { count = 100, colors = ['#d9b45b', '#a87b2d', '#efe0b4', '#7d2e22', '#4c5a34', '#34445f'] }: ConfettiBurstProps = $props();

	const random = (min: number, max: number) => min + Math.random() * (max - min);

	function throwFrom(x: number, y: number, emoji: string[]) {
		const pieces = Array.from({ length: count }, (_, i) => {
			const angle = random(-1, 1); // 0 is straight up.
			const power = random(0.2, 1) * Math.min(innerHeight * 0.7, 550);
			return {
				emoji: emoji[i % emoji.length],
				color: colors[i % colors.length],
				across: Math.sin(angle) * power,
				up: Math.cos(angle) * power,
				spin: random(-1500, 1500),
				seconds: random(2, 3.5)
			};
		});
		return { x, y, pieces };
	}

	// Each burst is separate, so a new one never interrupts the last.
	let bursts = $state.raw<ReturnType<typeof throwFrom>[]>([]);

	/** Throws confetti from the middle of an element, or of the screen. */
	export function fire(from?: Element, emoji: string[] = []) {
		const box = from?.getBoundingClientRect() ?? { x: 0, y: 0, width: innerWidth, height: innerHeight };
		const burst = throwFrom(box.x + box.width / 2, box.y + box.height / 2, emoji);
		bursts = [...bursts, burst];
		setTimeout(() => (bursts = bursts.filter((other) => other !== burst)), 3500);
	}
</script>

{#each bursts as burst (burst)}
	<!-- A popover sits on top of everything, even an open dialog. -->
	<div class="burst" popover="manual" aria-hidden="true" {@attach (layer) => layer.showPopover?.()}>
		{#each burst.pieces as { emoji, color, across, up, spin, seconds }, i (i)}
			<span
				class={{ paper: !emoji }}
				style:left="{burst.x}px"
				style:top="{burst.y}px"
				style:background={emoji ? undefined : color}
				style:--across="{across}px"
				style:--up="{-up}px"
				style:--spin="{spin}deg"
				style:animation-duration="{seconds}s">{emoji}</span
			>
		{/each}
	</div>
{/each}

<style>
	.burst {
		position: fixed;
		inset: 0;
		z-index: 9999; /* For older browsers, which don't have popovers. */
		width: 100%;
		height: 100%;
		padding: 0;
		border: 0;
		overflow: hidden;
		background: none;
		pointer-events: none;
	}

	/* Going across and going up and down are separate, because only one of them is pulled by gravity. */
	span {
		position: absolute;
		font-size: 1.75rem;
		line-height: 1;
		animation:
			across cubic-bezier(0.1, 0.8, 0.3, 1) both,
			up-and-down both;
	}

	.paper {
		width: 0.6rem;
		height: 0.9rem;
	}

	@keyframes across {
		to {
			translate: var(--across);
		}
	}

	@keyframes up-and-down {
		0% {
			transform: none;
			animation-timing-function: cubic-bezier(0.1, 0.8, 0.3, 1);
		}
		25% {
			transform: translateY(var(--up)) rotate3d(1, 0.6, 0.4, calc(var(--spin) / 2));
			animation-timing-function: cubic-bezier(0.4, 0, 0.8, 0.9);
		}
		85% {
			opacity: 1;
		}
		100% {
			transform: translateY(80vh) rotate3d(1, 0.6, 0.4, var(--spin));
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.burst {
			display: none;
		}
	}
</style>
