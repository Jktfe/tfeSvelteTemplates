<!--
  InfiniteCardSlider — a row of cards that never ends. Drag it, swipe it, press a
  card at the side, or use the buttons.

  With less motion, it changes cards without sliding. Without JavaScript, the
  cards sit in a row that you can scroll.

  No dependencies beyond Svelte 5.
  Start with:
    <InfiniteCardSlider items={['One', 'Two', 'Three', 'Four', 'Five']}>
      {#snippet children(word)}<div class="your-card">{word}</div>{/snippet}
    </InfiniteCardSlider>
  Add `fan` to hold them like a hand of playing cards.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface InfiniteCardSliderProps<T> {
		items: T[];
		/** How to draw one card. */
		children: Snippet<[item: T, index: number]>;
		/** What the cards are, for screen readers. */
		label?: string;
		/** Holds the cards like a hand of playing cards, instead of in a row. */
		fan?: boolean;
	}
</script>

<script lang="ts" generics="T">
	let { items, children, label = 'Cards', fan = false }: InfiniteCardSliderProps<T> = $props();

	/** How many cards it has gone past. It can go below 0, or past the last one, and just keeps going. */
	let turn = $state(0);
	const count = $derived(items.length);
	/** The card at the front. */
	const front = $derived(((Math.round(turn) % count) + count) % count);

	/**
	 * Which place in the endless row a card is standing in. With 5 cards, the first could be
	 * in place 0, 5, 10 or -5, so this picks the one nearest the front.
	 */
	const placeOf = (i: number) => i + Math.round((turn - i) / count) * count;

	/** How far a card is from the front: 0 is front and centre. */
	const awayOf = (i: number) => placeOf(i) - turn;

	/** Cards this far from the front have faded out. */
	const edge = $derived(Math.min(fan ? 2.5 : 3, count / 2));

	const step = (by: number) => (turn = Math.round(turn) + by);

	/** The drag that's going on, if there is one. */
	let drag = $state.raw<{ x: number; time: number; width: number; speed: number; moved: boolean }>();
	/** Letting go of a drag also counts as a press, so that press has to be ignored. */
	let justDragged = false;

	function grab(event: PointerEvent & { currentTarget: HTMLElement }) {
		justDragged = false;
		if (!event.isPrimary || event.button !== 0 || count < 2) return;
		const { clientWidth, clientHeight } = event.currentTarget.children[0];
		// From the middle of one card to the next. In a fan, that's 9 degrees (0.157) round a point 4 cards down.
		const width = (fan ? (clientWidth * 4 - clientHeight / 2) * 0.157 : clientWidth * 1.04) || 1;
		drag = { x: event.clientX, time: event.timeStamp, width, speed: 0, moved: false };
	}

	function pull(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (!event.buttons) drag = undefined; // They let go outside.
		if (!drag || !event.isPrimary) return;
		const distance = (drag.x - event.clientX) / drag.width; // In cards.
		if (!drag.moved && Math.abs(distance) < 0.03) return; // It's still a press.
		if (!drag.moved) {
			event.currentTarget.setPointerCapture(event.pointerId);
			turn = whereItIs(event.currentTarget, drag.width);
		}
		turn += distance;
		const speed = distance / Math.max(event.timeStamp - drag.time, 1);
		drag = { ...drag, x: event.clientX, time: event.timeStamp, speed, moved: true };
	}

	/** It may still be sliding when someone grabs it, so look at where the front card really is. */
	function whereItIs(row: HTMLElement, width: number) {
		const middle = (el: Element) => el.getBoundingClientRect().left + el.getBoundingClientRect().width / 2;
		return placeOf(front) - (middle(row.children[front]) - middle(row)) / width;
	}

	function letGo(event: PointerEvent) {
		if (!drag || !event.isPrimary) return;
		// A quick flick goes further, by two cards at most. It isn't one if they stopped first, or the page took over to scroll.
		const flick = event.type === 'pointerup' && event.timeStamp - drag.time < 100;
		const extra = flick ? Math.min(2, Math.max(-2, drag.speed * 250)) : 0;
		if (drag.moved) turn = Math.round(turn + extra);
		justDragged = drag.moved;
		drag = undefined;
	}

	/** Pressing a card at the side brings it to the front, unless they pressed a link or a button on it. */
	function press(event: MouseEvent, place: number) {
		if (!(event.target as Element).closest('a, button, input, select, textarea, label')) turn = place;
	}

	function ignoreDrags(event: MouseEvent) {
		if (!justDragged) return;
		justDragged = false;
		event.preventDefault();
		event.stopPropagation();
	}

	/** Reaching a card with Tab brings it to the front too. */
	function reach(event: FocusEvent, place: number) {
		if ((event.target as Element).matches(':focus-visible')) turn = place;
	}
</script>

<div class="card-slider" role="group" aria-roledescription="carousel" aria-label={label}>
	<!-- Dragging is an extra. The buttons below do the same for keyboards and screen readers. -->
	<ul role="list"
		class={{ held: drag?.moved, fan }}
		style:--edge={edge}
		onpointerdown={grab}
		onpointermove={pull}
		onpointerup={letGo}
		onpointercancel={letGo}
		onclickcapture={ignoreDrags}
		ondragstart={(event) => event.preventDefault()}
	>
		<!-- A card that goes off one end gets a new place, so it's drawn afresh at the other. -->
		{#each items as item, i (placeOf(i))}
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
			<li class={{ gone: Math.abs(awayOf(i)) >= edge }} style:--away={awayOf(i)} style:--far={Math.abs(awayOf(i))} onclick={(event) => press(event, placeOf(i))} onfocusin={(event) => reach(event, placeOf(i))}>
				{@render children(item, i)}
			</li>
		{/each}
	</ul>

	<div class="controls" hidden={count < 2}>
		<button type="button" aria-label="Previous card" onclick={() => step(-1)}>←</button>
		<span role="status">{front + 1} of {count}</span>
		<button type="button" aria-label="Next card" onclick={() => step(1)}>→</button>
	</div>
</div>

<style>
	.card-slider {
		container-type: inline-size; /* So 100cqi is as wide as the slider's own space. */
		width: 100%; /* Asking that means it can't get its width from the cards. */
	}

	/* Every card shares one space in the middle, so the row is as tall as the tallest card. */
	ul {
		--wide: var(--card-width, min(18rem, 72cqi));
		display: grid;
		grid-template-columns: var(--wide);
		justify-content: center;
		margin: 0;
		padding: 1rem 0 2rem; /* Room for a shadow. */
		list-style: none;
		overflow: hidden;
		overflow: clip; /* Unlike hidden, this never scrolls when someone reaches a card with Tab. */
		cursor: grab;
		touch-action: pan-y pinch-zoom; /* A sideways swipe moves the cards. The page still scrolls and zooms. */
		user-select: none;
		-webkit-user-select: none;
	}

	ul:active {
		cursor: grabbing;
	}

	/* --away is how many places a card is from the front: -1 is just to the left, and 2 is two to the right. */
	li {
		display: grid;
		grid-template-columns: minmax(0, 1fr); /* So a long word can't make a card wider than its place. */
		grid-area: 1 / 1;
		overflow-wrap: anywhere;
		z-index: calc(100 - var(--far));
		opacity: calc((var(--edge) - var(--far)) * 2); /* Fades out as it nears the edge. */
		transform: translateX(calc(var(--away) * 104%)) scale(calc(1 - var(--far) * 0.08)) rotate(calc(var(--away) * var(--card-tilt, 2deg)));
	}

	/* You can't see it, so you can't press it. */
	.gone {
		pointer-events: none;
	}

	/* Cards in a hand all turn round one point, far below them. */
	.fan {
		--wide: var(--card-width, min(12rem, 50cqi));
		padding-bottom: calc(var(--wide) * 0.42); /* Room for the lowest corners. */
	}

	.fan li {
		transform-origin: 50% calc(var(--wide) * 4);
		transform: rotate(calc(var(--away) * 9deg));
	}

	@media (prefers-reduced-motion: no-preference) {
		ul:not(.held) li {
			transition:
				transform 0.6s cubic-bezier(0.2, 0.8, 0.3, 1),
				opacity 0.6s;
		}
	}

	.controls:not([hidden]) {
		direction: ltr; /* The next card is always on the right, even on a right-to-left page. */
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 1rem;
	}

	.controls button {
		width: 2.75rem;
		height: 2.75rem;
		border: 1px solid;
		border-radius: 50%;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	.controls button:focus-visible {
		outline: 3px solid;
		outline-offset: 3px;
	}

	/* Without JavaScript nothing can slide, so lay the cards out in a row to scroll. */
	@media (scripting: none) {
		ul {
			grid-auto-flow: column;
			grid-auto-columns: var(--wide);
			justify-content: start;
			gap: 1rem;
			overflow-x: auto;
		}

		li,
		.fan li {
			grid-area: auto;
			opacity: 1;
			transform: none;
		}

		.gone {
			pointer-events: auto; /* They're all on show here. */
		}

		.controls:not([hidden]) {
			display: none;
		}
	}
</style>
