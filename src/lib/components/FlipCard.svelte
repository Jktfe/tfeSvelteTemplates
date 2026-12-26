<!--
  FlipCard — a card with two sides. Press it to turn it over.

  Only the side facing you can be reached with Tab or a screen reader. With less
  motion, it changes sides without turning. Without JavaScript, both sides show.

  No dependencies beyond Svelte 5.
  Start with:
    <FlipCard>
      {#snippet front()}<p>Question</p>{/snippet}
      {#snippet back()}<p>Answer</p>{/snippet}
    </FlipCard>
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface FlipCardProps {
		front: Snippet;
		back: Snippet;
		/** Whether the back is showing. Use bind:flipped to turn it over yourself. */
		flipped?: boolean;
		/** What screen readers call the button in the corner. */
		label?: string;
	}
</script>

<script lang="ts">
	let { front, back, flipped = $bindable(false), label = 'Turn over' }: FlipCardProps = $props();

	let button: HTMLButtonElement;

	/** Pressing anywhere turns it over, except on a link or a control of your own. */
	function press(event: MouseEvent) {
		const control = (event.target as Element).closest('a, button, input, select, textarea, label, summary');
		const selecting = getSelection()?.toString(); // Someone is copying the words.
		if (control === button || (!control && !selecting)) flipped = !flipped;
	}
</script>

<div class={['flip-card', { flipped }]} role="presentation" onclick={press}>
	<div class="tfe-flip-card-inside">
		<div class="side front">{@render front()}</div>
		<div class="side back">{@render back()}</div>
	</div>
	<!-- For keyboards and screen readers, and to show that there's another side. -->
	<button bind:this={button} type="button" aria-label={label} aria-pressed={flipped}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5" /></svg>
	</button>
</div>

<style>
	.flip-card {
		position: relative;
		perspective: 60rem; /* How far away you are. Closer makes the turn more dramatic. */
		cursor: pointer;
	}

	/* Both sides share one space, so the card is as big as the bigger side. */
	.tfe-flip-card-inside {
		display: grid;
		height: 100%;
		transform-style: preserve-3d; /* Without this, the sides would be flat pictures. */
	}

	.side {
		display: grid;
		grid-area: 1 / 1;
		min-width: 0;
		-webkit-backface-visibility: hidden;
		backface-visibility: hidden; /* You can't see a side from behind. */
	}

	.back,
	.flipped .tfe-flip-card-inside {
		transform: rotateY(180deg);
	}

	/* Keeps Tab and screen readers away from the side that's facing away. */
	.flip-card:not(.flipped) .back,
	.flipped .front {
		visibility: hidden;
	}

	/* While it turns, both sides count as visible. */
	@media (prefers-reduced-motion: no-preference) {
		.tfe-flip-card-inside,
		.side {
			transition:
				transform 0.6s ease-in-out,
				visibility 0.6s;
		}
	}

	button {
		position: absolute;
		right: 0.5rem;
		bottom: 0.5rem;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0.625rem;
		border: 0;
		border-radius: 50%;
		background: rgb(0 0 0 / 0.6); /* Shows up on any card. */
		color: #ffffff;
		cursor: pointer;
	}

	button:focus-visible {
		outline: 3px solid #ffffff;
		box-shadow: 0 0 0 6px #000000;
	}

	svg {
		display: block;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	/* Without JavaScript nothing can turn, so show one side under the other. */
	@media (scripting: none) {
		.side {
			grid-area: auto;
			transform: none;
			visibility: visible !important;
		}

		button {
			display: none;
		}
	}
</style>
