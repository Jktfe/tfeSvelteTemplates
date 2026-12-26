<!--
  MagicCard — a card that catches the light. It follows your pointer like a lamp,
  and cards next to each other light up together as it passes between them.

  When cards first come into view, the light passes over them once and rests on a
  corner. It also goes to whatever you reach with Tab. With less motion, it's
  already resting there.

  No dependencies beyond Svelte 5.
  Start with:
    <MagicCard>Anything you like</MagicCard>
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	export interface MagicCardProps extends HTMLAttributes<HTMLDivElement> {
		children: Snippet;
		/** The colour of the light. */
		color?: string;
		/** How far the light reaches, in pixels. */
		size?: number;
	}
</script>

<script lang="ts">
	let { children, color = '#f97316', size = 320, class: className, ...rest }: MagicCardProps = $props();

	let card: HTMLElement;
	/** Where the light is, measured from the card's top left corner. While it's empty, the light rests. */
	let spot = $state.raw<{ x: number; y: number }>();
	/** How long the light takes to reach this card the first time. Once someone has moved the light, there's no need for it. */
	let wait = $state<number>();

	/** The light follows someone while they're anywhere among the cards, so every card with the same parent does this together. */
	function shine(x: number, y: number) {
		const group = card.parentElement!.getBoundingClientRect();
		const among = x > group.left && x < group.right && y > group.top && y < group.bottom;
		const { left, top } = card.getBoundingClientRect();
		spot = among ? { x: x - left, y: y - top } : undefined;
		if (among) wait = undefined;
	}

	/** Someone using a keyboard gets the light too. */
	function shineOn(target: Element) {
		if (!target.matches(':focus-visible')) return;
		const { left, top, width, height } = target.getBoundingClientRect();
		shine(left + width / 2, top + height / 2);
	}

	$effect(() => {
		const watcher = new IntersectionObserver(([{ isIntersecting, boundingClientRect }]) => {
			if (!isIntersecting) return;
			if (!spot) wait = Math.max(0, boundingClientRect.left); // Cards further right wait longer, as if one lamp is passing.
			watcher.disconnect();
		});
		watcher.observe(card);
		return () => watcher.disconnect();
	});
</script>

<svelte:window onpointermove={(event) => shine(event.clientX, event.clientY)} onfocusin={(event) => shineOn(event.target as Element)} />

<div
	{...rest}
	bind:this={card}
	class={['magic-card', { arriving: wait !== undefined }, className]}
	style:--color={color}
	style:--size="{size}px"
	style:--wait="{wait ?? 0}ms"
	style:--x={spot && `${spot.x}px`}
	style:--y={spot && `${spot.y}px`}
>
	{@render children()}
</div>

<style>
	/* Telling the browser these are lengths lets it slide the light from place to place. */
	@property --x {
		syntax: '<length-percentage>';
		inherits: false;
		initial-value: 80%;
	}
	@property --y {
		syntax: '<length-percentage>';
		inherits: false;
		initial-value: 0%;
	}

	/*
	 * Four layers, from the top: a soft glow, the card itself, a bright light that only shows at the edge, and the edge.
	 * The first two stop inside the border, which is see-through, so the last two show there.
	 */
	.magic-card {
		color-scheme: light dark;
		--surface: var(--magic-card-surface, light-dark(#fff, #18181b));
		--edge: light-dark(#d4d4d8, #3f3f46);
		--place: circle var(--size) at var(--x, 80%) var(--y, 0%);
		box-sizing: border-box;
		padding: min(1.5rem, 6vw); /* Less on a small phone with large text, so the words have room. */
		border: 2px solid transparent;
		border-radius: 1rem;
		background:
			radial-gradient(var(--place), color-mix(in srgb, var(--color) 30%, transparent), transparent) padding-box,
			linear-gradient(var(--surface), var(--surface)) padding-box,
			radial-gradient(var(--place), var(--color), transparent) border-box,
			var(--edge) border-box;
		color: light-dark(#18181b, #fafafa);
		overflow-wrap: anywhere;
	}

	:global([data-theme='light']) .magic-card {
		color-scheme: light;
	}
	:global([data-theme='dark']) .magic-card {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .magic-card {
		color-scheme: light;
	}

	@media (prefers-reduced-motion: no-preference) {
		.magic-card {
			transition:
				--x 0.25s ease-out,
				--y 0.25s ease-out;
		}

		.arriving {
			animation: arrive 1.2s ease-out var(--wait) backwards;
		}
	}

	@keyframes arrive {
		from {
			--x: calc(-1 * var(--size));
			--y: 100%;
		}
	}
</style>
