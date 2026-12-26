<!--
  CardStackMotionFlip — a deck of cards. Drag the top one left or right and let
  go, and it flies off and tucks in at the back. Previous and Next do the same.

  With less motion, the cards change places without flying. Without JavaScript,
  they're all laid out in rows.

  No dependencies beyond Svelte 5.
  Start with <CardStackMotionFlip cards={[{ title: 'Beach', image: '/beach.jpg' }, …]} />.
-->
<script lang="ts" module>
	export interface DeckCard {
		title: string;
		/** A line or two under the title. */
		content?: string;
		image?: string;
	}

	export interface CardStackMotionFlipProps {
		cards: DeckCard[];
		/** What the cards are, for screen readers. */
		label?: string;
	}
</script>

<script lang="ts">
	let { cards, label = 'Cards' }: CardStackMotionFlipProps = $props();

	let turn = $state(0); // It keeps counting, and can go below 0.
	const wrap = (i: number) => ((i % cards.length) + cards.length) % cards.length;
	const top = $derived(wrap(turn));

	let list: HTMLElement;

	/**
	 * Flies a card out to one side and back in again: 1 is right, and -1 is left.
	 * It ends up wherever the styles put it, so there's no need to say where that is.
	 */
	function fly(card: number, side: number, startsOnTop: boolean) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const item = list.children[card];
		const start = getComputedStyle(item).transform;
		const out = `perspective(60rem) translateX(${side * 110}%) rotateY(${side * 50}deg)`;
		// It passes the other cards while it's out there, so that's when it goes above or below them.
		const [before, after] = startsOnTop ? [cards.length + 1, 0] : [0, cards.length + 1];
		item.animate(
			[
				{ transform: start, zIndex: before, easing: 'ease-out' },
				{ transform: out, zIndex: before, offset: 0.5 },
				{ transform: out, zIndex: after, offset: 0.5, easing: 'ease-in-out' },
				{ zIndex: after }
			],
			600
		);
	}

	function next(side = -1) {
		fly(top, side, true);
		turn++;
	}

	function previous() {
		turn--;
		fly(top, -1, false);
	}

	/** The drag that's going on, if there is one. */
	let drag = $state.raw<{ start: number; x: number; time: number; speed: number; moved: boolean }>();
	const pulled = $derived(drag?.moved ? drag.x - drag.start : 0);

	function grab(event: PointerEvent) {
		if (!event.isPrimary || event.button !== 0 || cards.length < 2) return;
		drag = { start: event.clientX, x: event.clientX, time: event.timeStamp, speed: 0, moved: false };
	}

	function pull(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (!event.buttons) drag = undefined; // They let go outside.
		if (!drag || !event.isPrimary) return;
		if (!drag.moved && Math.abs(event.clientX - drag.start) < 5) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		const speed = (event.clientX - drag.x) / Math.max(event.timeStamp - drag.time, 1);
		drag = { ...drag, x: event.clientX, time: event.timeStamp, speed, moved: true };
	}

	function letGo(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (!drag || !event.isPrimary) return;
		// It goes if it was pulled a quarter of the way, or flicked. Otherwise it slides back.
		const far = Math.abs(pulled) > event.currentTarget.offsetWidth / 4;
		const flicked = Math.abs(drag.speed) > 0.5 && event.timeStamp - drag.time < 100;
		if (event.type === 'pointerup' && (far || flicked)) next(Math.sign(pulled));
		drag = undefined;
	}
</script>

<div class="tfe-deck" role="group" aria-label={label}>
	<!-- Dragging is an extra. The buttons below do the same for keyboards and screen readers. -->
	<ul role="list" bind:this={list} style:--count={cards.length}>
		{#each cards as card, i (i)}
			<li
				class={{ top: i === top, held: i === top && drag?.moved }}
				aria-hidden={i !== top || undefined}
				style:--place={wrap(i - turn)}
				style:--pulled={i === top ? pulled : 0}
				onpointerdown={grab}
				onpointermove={pull}
				onpointerup={letGo}
				onpointercancel={letGo}
			>
				{#if card.image}<img src={card.image} alt="" draggable="false" />{/if}
				<div class="tfe-deck-words">
					<strong>{card.title}</strong>
					{#if card.content}<p>{card.content}</p>{/if}
				</div>
			</li>
		{/each}
	</ul>

	{#if cards.length > 1}
		<div class="tfe-deck-controls">
			<button type="button" onclick={previous}>Previous</button>
			<p role="status"><span class="tfe-deck-hidden">{cards[top].title}.</span> {top + 1} of {cards.length}</p>
			<button type="button" onclick={() => next()}>Next</button>
		</div>
	{/if}
</div>

<style>
	.tfe-deck {
		--width: 20rem; /* How wide a card is, if there's room. */
		position: relative;
		width: 100%;
		overflow: hidden; /* A card can fly off the side without making the page wider. */
	}

	ul {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		isolation: isolate; /* Keeps the cards' order to themselves. */
		width: min(var(--width), 100%);
		margin: 0 auto;
		padding: 2rem 0 2.5rem; /* Room for a card to lean, and for the ones that peek out underneath. */
		list-style: none;
	}

	/* An empty box that sets the cards' shape. If one has a lot of words, they all get taller. */
	ul::before {
		content: '';
		grid-area: 1 / 1;
		aspect-ratio: 3 / 4;
	}

	/* The cards share one space, and each one further back sits a little lower and smaller. */
	li {
		--back: min(var(--place), 2);
		grid-area: 1 / 1;
		position: relative;
		z-index: calc(var(--count) - var(--place));
		display: flex;
		flex-direction: column;
		justify-content: end;
		margin: 0;
		overflow: hidden;
		border-radius: 1rem;
		background: #1c2433;
		box-shadow: 0 0.4rem 1rem rgb(0 0 0 / 0.3);
		color: #fff;
		transform: translateX(calc(var(--pulled) * 1px)) translateY(calc(var(--back) * 1rem)) rotate(calc(var(--pulled) * 0.04deg))
			scale(calc(1 - var(--back) * 0.06));
		transform-origin: bottom;
	}
	.top {
		cursor: grab;
		touch-action: pan-y pinch-zoom; /* A sideways swipe moves the card. The page still scrolls and zooms. */
		user-select: none;
		-webkit-user-select: none;
	}
	.held {
		cursor: grabbing;
	}

	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.tfe-deck-words {
		position: relative; /* In front of the picture. */
		padding: 4rem 1rem 1.25rem;
		background: linear-gradient(transparent, rgb(0 0 0 / 0.75) 4rem);
		overflow-wrap: anywhere;
	}
	li:not(.top) .tfe-deck-words {
		opacity: 0; /* So the pictures peek out, not half a sentence. */
	}
	strong {
		font-size: 1.35rem;
		line-height: 1.2;
	}
	li p {
		margin: 0.35rem 0 0;
		line-height: 1.45;
	}

	.tfe-deck-controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		width: min(var(--width), 100%);
		margin: 0 auto;
		box-sizing: border-box;
		padding: 5px; /* Room for the focus ring. */
	}
	.tfe-deck-controls p {
		margin: 0;
	}
	button {
		min-height: 2.75rem;
		padding: 0 1rem;
		border: 1px solid currentColor;
		border-radius: 0.5rem;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	button:focus-visible {
		outline: 3px solid currentColor;
		outline-offset: 2px;
	}

	.tfe-deck-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	@media (prefers-reduced-motion: no-preference) {
		li:not(.held) {
			transition: transform 0.4s ease-out;
		}
		.tfe-deck-words {
			transition: opacity 0.4s;
		}
	}

	/* Without JavaScript the cards can't move, so lay them all out. */
	@media (scripting: none) {
		ul {
			grid-template-columns: repeat(auto-fill, minmax(min(12rem, 100%), 1fr));
			gap: 1rem;
			width: auto;
		}
		ul::before {
			display: none;
		}
		li {
			grid-area: auto;
			aspect-ratio: 3 / 4;
			transform: none;
		}
		li:not(.top) .tfe-deck-words {
			opacity: 1;
		}
		.tfe-deck-controls {
			display: none;
		}
	}
</style>
