<!--
  ExplainerCanvas — a board of cards joined by threads, for explaining an idea.
  People open a card to read it, then follow a thread to the next one.

  A card is { id, title, x, y, links }. x and y are its top left corner, in
  pixels. links are the ids of the cards it leads to. Add anything else you
  like to a card, and use it to draw what's inside.

  With little room, it's a plain list. Without JavaScript, it all still works.

  No dependencies beyond Svelte 5.
  Start with:
    <ExplainerCanvas {cards}>
      {#snippet children(card)}<p>{card.words}</p>{/snippet}
    </ExplainerCanvas>
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface ExplainerCard {
		id: string;
		title: string;
		/** Pixels from the left of the board. */
		x: number;
		/** Pixels from the top of the board. */
		y: number;
		/** The ids of the cards it leads to. */
		links?: string[];
	}

	export interface ExplainerCanvasProps<Card extends ExplainerCard> {
		cards: Card[];
		/** What's inside a card when it's open. */
		children: Snippet<[card: Card]>;
		/** What shows on a card before it's opened. It starts as the title. */
		cover?: Snippet<[card: Card]>;
		/** Starts with the whole board in view, however small that makes it. */
		seeAll?: boolean;
		/** What the board is about, for screen readers. */
		label?: string;
	}

	/** How wide a card is, in pixels. */
	const WIDE = 220;
	/** Room round the edge of the board. */
	const EDGE = 40;
	/** How far down a card its thread is tied. */
	const KNOT = 12;
</script>

<script lang="ts" generics="Card extends ExplainerCard">
	import { onMount } from 'svelte';

	let { cards, children, cover, seeAll = false, label = 'Board' }: ExplainerCanvasProps<Card> = $props();

	const uid = $props.id();
	let board: HTMLElement;
	/** The card that's open. Its threads light up. */
	let current = $state('');
	/** 1 is full size. Smaller fits the whole board in. */
	let zoom = $state(1);
	/** Without JavaScript the button can't do anything, so it's hidden until this is true. */
	let ready = $state(false);

	const width = $derived(Math.max(0, ...cards.map((card) => card.x)) + WIDE + EDGE * 2);
	const height = $derived(Math.max(0, ...cards.map((card) => card.y)) + 300 + EDGE * 2);

	/** The cards that a card leads to. */
	const linksOf = (card: Card) => cards.filter(({ id }) => card.links?.includes(id));

	/** One thread for each link, hanging down a little in the middle. */
	const threads = $derived(
		cards.flatMap((from) =>
			linksOf(from)
				// If two cards lead to each other, one thread will do.
				.filter((to) => !(to.links?.includes(from.id) && to.id < from.id))
				.map((to) => {
					const [x1, y1, x2, y2] = [from.x + WIDE / 2, from.y + KNOT, to.x + WIDE / 2, to.y + KNOT];
					return { ends: [from.id, to.id], path: `M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + 40} ${x2} ${y2}` };
				})
		)
	);

	/** Slides the board until you can see the whole card. */
	function slideTo(card: Element) {
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		// Wait a moment: a card that's opening gets taller, and the browser may be scrolling too.
		requestAnimationFrame(() =>
			card.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: still ? 'auto' : 'smooth' })
		);
	}

	/** Goes in to full size, and shows the whole card. */
	function show(card: Element) {
		zoom = 1;
		slideTo(card);
	}

	/** Tab can stop at a card that's half out of sight. A mouse is left alone, or the card would slide out from under it. */
	function focused(event: FocusEvent & { currentTarget: HTMLElement }) {
		if (event.currentTarget.matches(':focus-visible')) slideTo(event.currentTarget);
	}

	/** Opens the card a thread leads to, and takes the keyboard there. */
	function follow(event: MouseEvent, id: string) {
		if (event.metaKey || event.ctrlKey || event.shiftKey) return; // They want a new tab.
		const card = document.getElementById(`${uid}-${id}`)!.closest('details')!;
		event.preventDefault();
		card.open = true;
		card.querySelector('summary')!.focus({ preventScroll: true });
		show(card);
	}

	function toggled(open: boolean, id: string) {
		if (open) current = id;
		else if (current === id) current = '';
	}

	/** Where the mouse was last, while it drags the board. */
	let mouse = { x: 0, y: 0 };

	/** The bare board, not a card, a scroll bar or the space beside the cards. */
	const isBare = (target: EventTarget | null) => target !== board && !(target as Element).closest('details');

	/** Takes hold of the board. Fingers and trackpads can scroll it already. */
	function grab(event: PointerEvent) {
		if (event.pointerType !== 'mouse' || event.button !== 0 || !isBare(event.target)) return;
		mouse = { x: event.clientX, y: event.clientY };
		board.setPointerCapture(event.pointerId); // So it can't slip off the edge.
	}

	/** Stops the browser from selecting words or picking up a picture as the board moves. */
	function hold(event: MouseEvent) {
		if (isBare(event.target)) event.preventDefault();
	}

	function drag(event: PointerEvent) {
		if (!board.hasPointerCapture(event.pointerId)) return;
		board.scrollLeft += mouse.x - event.clientX;
		board.scrollTop += mouse.y - event.clientY;
		mouse = { x: event.clientX, y: event.clientY };
	}

	/** Shrinks the board until it all fits. */
	function fit() {
		zoom = Math.min(1, board.clientWidth / width, board.clientHeight / height) || 1; // It has no size while it's hidden.
	}

	onMount(() => {
		ready = true;
		if (seeAll) fit();
	});
</script>

<section class="tfe-explainer" aria-label={label}>
	<!-- Dragging is an extra. Tab and the scroll bars go everywhere too. -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div class="tfe-explainer-board" bind:this={board} onpointerdown={grab} onmousedown={hold} onpointermove={drag}>
		<div class="tfe-explainer-inside" style:--tfe-wide="{width}px" style:--tfe-tall="{height}px" style:--tfe-zoom={zoom}>
			<svg {width} {height} aria-hidden="true">
				<g transform="translate({EDGE} {EDGE})">
					{#each threads as { ends, path } (ends.join(' '))}
						<path class={{ 'tfe-explainer-lit': ends.includes(current) }} d={path} />
					{/each}
				</g>
			</svg>

			<ul role="list">
				{#each cards as card (card.id)}
					<li style:--tfe-x="{card.x + EDGE}px" style:--tfe-y="{card.y + EDGE}px">
						<!-- Sharing a name means only one is open at a time. -->
						<details name={uid} ontoggle={(event) => toggled(event.currentTarget.open, card.id)}>
							<summary onfocus={focused} onclick={(event) => show(event.currentTarget.parentElement!)}>
								{#if cover}{@render cover(card)}{:else}{card.title}{/if}
							</summary>
							<!-- The id is in here because following a link to something hidden opens the card, even without JavaScript. -->
							<div class="tfe-explainer-more" id="{uid}-{card.id}">
								{@render children(card)}
								{#each linksOf(card) as { id, title } (id)}
									<a href="#{uid}-{id}" onclick={(event) => follow(event, id)}>{title}</a>
								{/each}
							</div>
						</details>
					</li>
				{/each}
			</ul>
		</div>
	</div>

	<button type="button" style:visibility={ready ? null : 'hidden'} aria-pressed={zoom < 1} onclick={() => (zoom < 1 ? (zoom = 1) : fit())}>See it all</button>
</section>

<style>
	.tfe-explainer {
		color-scheme: light dark;
		--tfe-board: var(--explainer-board, light-dark(#f4f1ea, #10151f));
		--tfe-card: var(--explainer-card, light-dark(#ffffff, #1d2431));
		--tfe-words: var(--explainer-text, light-dark(#10151f, #f4f1ea));
		--tfe-thread: var(--explainer-thread, light-dark(#a87b2d, #d9b45b));
		container-type: inline-size; /* So it can tell how much room it has. */
		width: 100%;
		color: var(--tfe-words);
	}
	:global([data-theme='light']) .tfe-explainer { color-scheme: light; }
	:global([data-theme='dark']) .tfe-explainer { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .tfe-explainer { color-scheme: light; }

	.tfe-explainer-board {
		border-radius: 0.5rem;
		background: var(--tfe-board);
	}

	/* With little room, it's a list. */
	ul {
		display: grid;
		gap: 0.75rem;
		margin: 0;
		padding: 0.75rem;
		list-style: none;
	}
	svg,
	button {
		display: none;
	}

	details {
		border-radius: 0.25rem;
		background: var(--tfe-card);
		box-shadow: 0 0.25rem 0.75rem rgb(0 0 0 / 0.25);
		overflow-wrap: anywhere;
		scroll-margin: 5rem 1.5rem 1.5rem; /* Room for a menu stuck to the top of the page. */
	}
	summary {
		padding: 0.75rem;
		border-radius: inherit;
		font-weight: 600;
		list-style: none;
		cursor: pointer;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.tfe-explainer-more {
		display: grid;
		gap: 0.5rem;
		padding: 0 0.75rem 0.75rem;
		line-height: 1.5;
	}
	.tfe-explainer-more a {
		padding: 0.6rem 0;
		border-top: 1px solid var(--tfe-thread);
		color: inherit;
		text-decoration: none;
	}
	.tfe-explainer-more a::after {
		content: ' →';
	}
	.tfe-explainer-more a:hover {
		text-decoration: underline;
	}
	:is(summary, a, button):focus-visible {
		outline: 3px solid var(--tfe-thread);
		outline-offset: 2px;
	}

	/* With plenty of room, it's a board. */
	@container (min-width: 40rem) {
		.tfe-explainer-board {
			height: var(--explainer-height, 34rem);
			overflow: auto;
			isolation: isolate; /* An open card can't cover anything else on your page. */
			cursor: grab;
		}
		.tfe-explainer-board:active {
			cursor: grabbing;
		}
		.tfe-explainer-inside {
			position: relative;
			margin: 0 auto;
			width: var(--tfe-wide);
			height: var(--tfe-tall);
			zoom: var(--tfe-zoom);
		}
		svg {
			position: absolute;
			top: 0;
			left: 0;
			display: block;
			fill: none;
			stroke: var(--tfe-thread);
			stroke-width: 1.5;
			opacity: 0.6;
		}
		.tfe-explainer-lit {
			stroke-width: 3;
		}
		ul {
			display: block;
			padding: 0;
		}
		li {
			position: absolute;
			left: var(--tfe-x);
			top: var(--tfe-y);
			width: 220px;
			cursor: auto;
		}
		li:has([open]) {
			z-index: 1; /* An open card covers the ones below it. */
		}
		button {
			display: block;
			margin: 0.75rem auto 0;
			min-height: 44px;
			padding: 0.5rem 1.1rem;
			border: 1px solid var(--tfe-thread);
			border-radius: 99px;
			background: var(--tfe-card);
			color: inherit;
			font: inherit;
			cursor: pointer;
		}
		button[aria-pressed='true'] {
			background: var(--tfe-words);
			color: var(--tfe-card);
		}
	}
</style>
