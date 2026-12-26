<!--
  Tilt3D — a card that tips as you point at it, as if you'd pressed it there,
  with light sliding across it.

  It's only decoration, so nothing important should depend on it. It does nothing
  on touch screens, or for people who prefer less motion.

  No dependencies beyond Svelte 5.
  Start with <Tilt3D><article>Your card</article></Tilt3D>.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface Tilt3DProps {
		/** The card to turn. It works best as one element. */
		children: Snippet;
		/** How far the card turns when you point at its edge, in degrees. */
		maxTilt?: number;
		/** Whether light follows the pointer. */
		glare?: boolean;
	}
</script>

<script lang="ts">
	let { children, maxTilt = 12, glare = true }: Tilt3DProps = $props();

	let card: HTMLElement;
	let tilted = $state(false);
	/** Where the pointer is. 0 is the left or top edge, and 1 is the right or bottom. */
	let x = $state(0.5);
	let y = $state(0.5);
	/** The card's own rounded corners, so the light can match them. */
	let corners = $state('');

	function follow(event: PointerEvent & { currentTarget: Element }) {
		if (event.pointerType === 'touch') return; // They're scrolling, not pointing.
		if (!tilted && card.firstElementChild) corners = getComputedStyle(card.firstElementChild).borderRadius;
		// Measure the outside, because it stays still while the card turns.
		const box = event.currentTarget.getBoundingClientRect();
		x = (event.clientX - box.x) / box.width;
		y = (event.clientY - box.y) / box.height;
		tilted = true;
	}
</script>

<div class="tilt" role="presentation" onpointermove={follow} onpointerleave={() => (tilted = false)}>
	<div
		bind:this={card}
		class={['tfe-tilt-card', { tilted }]}
		style:--turn-x="{(0.5 - y) * 2 * maxTilt}deg"
		style:--turn-y="{(x - 0.5) * 2 * maxTilt}deg"
	>
		{@render children()}
		{#if glare}
			<div class="glare" style:--x="{x * 100}%" style:--y="{y * 100}%" style:border-radius={corners}></div>
		{/if}
	</div>
</div>

<style>
	/* As wide as the card needs. In a grid or a flex row, it stretches to match the others. */
	.tilt {
		display: inline-grid;
		max-width: 100%;
		vertical-align: top;
		perspective: 1000px; /* How close you are to it. Smaller looks more dramatic. */
	}

	.tfe-tilt-card {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
	}

	.glare {
		position: absolute;
		inset: 0;
		background: radial-gradient(circle at var(--x) var(--y), rgb(255 255 255 / 0.35), transparent 60%);
		opacity: 0;
		pointer-events: none; /* Clicks go through to the card. */
	}

	@media (prefers-reduced-motion: no-preference) {
		.tfe-tilt-card {
			transition: transform 0.5s ease-out; /* Settles back slowly… */
		}

		.tfe-tilt-card.tilted {
			transform: rotateX(var(--turn-x)) rotateY(var(--turn-y)) scale(1.04);
			transition-duration: 0.15s; /* …but keeps up with the pointer. */
		}

		.glare {
			transition: opacity 0.3s;
		}

		.tilted .glare {
			opacity: 1;
		}
	}
</style>
