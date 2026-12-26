<!--
  FanDeckCarousel — a hand of cards. Swing it round with a finger or a mouse,
  or press a card, and the one at the top comes up out of the hand.

  The buttons do the same for the keyboard. With less motion, the cards change
  places without swinging. Without JavaScript, they're laid out on the table.

  No dependencies beyond Svelte 5.
  Start with <FanDeckCarousel cards={[{ title: 'The Kettle', text: 'It will boil.' }, …]} />.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface FanCard {
		title: string;
		text?: string;
		/** What to print in the corners. Without this, it's the card's number. */
		corner?: string;
	}

	export interface FanDeckCarouselProps<T extends FanCard> {
		cards: T[];
		/** Draws a picture on each card, if you'd like one. */
		picture?: Snippet<[card: T]>;
		/** Which card is up, counting from 0. Use bind:index to read it, or to swing the hand yourself. */
		index?: number;
		/** What the cards are, for screen readers. */
		label?: string;
	}

	/** The angle from one card to the next, in degrees. */
	const spread = 9;
</script>

<script lang="ts" generics="T extends FanCard">
	let { cards, picture, index = $bindable(0), label = 'Cards' }: FanDeckCarouselProps<T> = $props();

	const last = $derived(cards.length - 1);
	const inHand = (place: number) => Math.max(0, Math.min(last, place));

	/** How far they've pulled the hand round, in cards. */
	let pulled = $state(0);
	/** Which way the hand is turned. At 2.5, it's halfway between two cards. */
	const turn = $derived(inHand(inHand(index) + pulled));
	/** The card that's up. */
	const top = $derived(Math.round(turn));

	/** The finger or mouse that's holding it. The speed is in cards per millisecond. */
	let drag = $state.raw<{ id: number; x: number; time: number; speed: number; moved: boolean }>();

	function grab(event: PointerEvent) {
		if (drag || event.button !== 0) return;
		drag = { id: event.pointerId, x: event.clientX, time: event.timeStamp, speed: 0, moved: false };
	}

	function pull(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (event.pointerId !== drag?.id) return;
		if (!event.buttons) return letGo(event); // They let go, and nobody told us.
		const x = event.clientX - drag.x;
		if (!drag.moved && Math.abs(x) < 5) return; // It's still a press.
		event.currentTarget.setPointerCapture(event.pointerId);
		// The middle of a card is 1.2 card heights from where the hand turns. This keeps the card under the finger.
		const perCard = event.currentTarget.children[0].clientHeight * 1.2 * ((spread * Math.PI) / 180);
		const moved = -x / perCard;
		pulled += moved;
		drag = { id: drag.id, x: event.clientX, time: event.timeStamp, speed: moved / Math.max(1, event.timeStamp - drag.time), moved: true };
	}

	function letGo(event: PointerEvent) {
		if (event.pointerId !== drag?.id) return;
		if (drag.moved) {
			// A quick flick carries on a little.
			const further = event.type === 'pointerup' && event.timeStamp - drag.time < 100 ? drag.speed * 150 : 0;
			index = inHand(Math.round(turn + further));
		} else if (event.type === 'pointerup') {
			const pressed = (event.target as Element).closest<HTMLElement>('[data-place]');
			if (pressed) index = Number(pressed.dataset.place);
		}
		pulled = 0;
		drag = undefined;
	}
</script>

<!-- They might move off the cards before they let go, so listen everywhere. -->
<svelte:window onpointerup={letGo} onpointercancel={letGo} />

<div class="tfe-fan">
	<!-- Dragging is an extra. The buttons below do the same. -->
	<ul class={{ 'tfe-fan-held': drag?.moved }} role="list" aria-label={label} onpointerdown={grab} onpointermove={pull}>
		{#each cards as card, i (i)}
			<li
				class={{ 'tfe-fan-top': i === top }}
				aria-current={i === top}
				data-place={i}
				style:rotate="{(i - turn) * spread}deg"
				style:z-index={-Math.abs(i - top)}
			>
				<div class="tfe-fan-card">
					<!-- In both corners, so you can see one whichever side of the hand it's on. -->
					<div class="tfe-fan-corners" aria-hidden="true">
						<span>{card.corner ?? i + 1}</span>
						<span>{card.corner ?? i + 1}</span>
					</div>
					{#if picture}<div class="tfe-fan-picture">{@render picture(card)}</div>{/if}
					<strong>{card.title}</strong>
					{#if card.text}<p>{card.text}</p>{/if}
				</div>
			</li>
		{/each}
	</ul>

	{#if cards.length > 1}
		<div class="tfe-fan-buttons">
			<button type="button" aria-disabled={top <= 0} onclick={() => (index = inHand(top - 1))}>Previous</button>
			<p role="status"><span class="tfe-fan-hidden">{cards[top].title}.</span> {top + 1} of {cards.length}</p>
			<button type="button" aria-disabled={top >= last} onclick={() => (index = inHand(top + 1))}>Next</button>
		</div>
	{/if}
</div>

<style>
	.tfe-fan {
		--width: 13rem; /* How wide each card is. */
		--paper: #fbf7ee;
		--ink: #10151f;
		position: relative;
		width: 100%;
	}

	ul {
		display: grid;
		justify-content: center;
		isolation: isolate; /* Keeps the cards' order to themselves. */
		margin: 0;
		padding: 3.5rem 0 3rem;
		overflow: hidden;
		overflow: clip;
		-webkit-mask: linear-gradient(#000 calc(100% - 4rem), transparent); /* The hand fades out at the bottom. */
		mask: linear-gradient(#000 calc(100% - 4rem), transparent);
		list-style: none;
		cursor: grab;
		touch-action: pan-y pinch-zoom; /* Sideways swings the cards. Up or down still scrolls the page. */
		user-select: none;
		-webkit-user-select: none;
	}
	ul:active {
		cursor: grabbing;
	}

	/* The cards are all in the same place. Each one turns round a point well below it, where your hand would be. */
	li {
		grid-area: 1 / 1;
		width: var(--width);
		min-height: calc(var(--width) * 1.5);
		margin: 0;
		transform-origin: 50% 170%;
	}

	.tfe-fan-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		height: 100%;
		padding: 0.6rem 0.9rem;
		border: 1px solid rgb(0 0 0 / 0.35);
		border-radius: 0.6rem;
		background: var(--paper);
		box-shadow: 0 0.2rem 0.8rem rgb(0 0 0 / 0.3);
		color: var(--ink);
		text-align: center;
	}
	.tfe-fan-top .tfe-fan-card {
		transform: translateY(-2rem);
	}

	.tfe-fan-corners {
		display: flex;
		justify-content: space-between;
		width: 100%;
		font-size: 0.9rem;
		line-height: 1.2;
	}
	.tfe-fan-picture {
		width: 75%;
		margin: 0.25rem 0 0.75rem;
	}
	strong {
		font-size: 1.25rem;
		line-height: 1.2;
	}
	.tfe-fan-card p {
		margin: 0.4rem 0 0.75rem;
		font-size: 0.95rem;
		line-height: 1.4;
		overflow-wrap: anywhere;
	}

	.tfe-fan-buttons {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 0.5rem;
	}
	.tfe-fan-buttons p {
		min-width: 4rem;
		margin: 0;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	/* Only for screen readers. */
	.tfe-fan-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	button {
		min-height: 2.75rem;
		padding: 0 1.1rem;
		border: 1px solid;
		border-radius: 99px;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	button[aria-disabled='true'] {
		opacity: 0.4;
		cursor: default;
	}
	button:focus-visible {
		outline: 3px solid;
		outline-offset: 3px;
	}

	@media (prefers-reduced-motion: no-preference) {
		li {
			transition: rotate 0.5s cubic-bezier(0.2, 0.8, 0.3, 1);
		}
		.tfe-fan-held li {
			transition-duration: 0.08s; /* Close behind the finger. */
		}
		.tfe-fan-card {
			transition: transform 0.3s ease-out;
		}
	}
	@media (hover: hover) {
		li:not(.tfe-fan-top):hover .tfe-fan-card {
			transform: translateY(-0.6rem);
		}
	}

	/* Without JavaScript nobody can swing them, so lay them out. */
	@media (scripting: none) {
		ul {
			grid-template-columns: repeat(auto-fit, var(--width));
			gap: 1rem;
			padding: 1rem 0;
			-webkit-mask: none;
			mask: none;
		}
		li {
			grid-area: auto;
			rotate: none !important;
		}
		.tfe-fan-top .tfe-fan-card {
			transform: none;
		}
		.tfe-fan-buttons {
			display: none;
		}
	}
</style>
