<!--
  Kanban — a board of cards that people move from column to column.

  Every card has a Move button that opens a small menu: Up, Down, and the other
  columns. The arrow keys work on it too, and a mouse can drag. Cards glide to
  their new place, or are just there for people who want less motion.

  No dependencies beyond Svelte 5.
  Start with:
    <Kanban bind:columns>{#snippet card(item)}{item.title}{/snippet}</Kanban>
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface KanbanColumn<T> {
		id: string;
		title: string;
		/** From top to bottom. */
		cards: T[];
		/** The most cards it can hold. Leave it out for no limit. */
		limit?: number;
	}

	export interface KanbanProps<T extends { id: string }> {
		/** From left to right. Use `bind:columns` to hear about every move. */
		columns: KanbanColumn<T>[];
		/** What goes on a card. Links and boxes to type in are fine. */
		card: Snippet<[item: T, column: KanbanColumn<T>]>;
		/** Runs once after each move, with the new board. */
		onChange?: (columns: KanbanColumn<T>[]) => void;
		/** What the board is, for screen readers. */
		label?: string;
	}
</script>

<script lang="ts" generics="T extends { id: string }">
	import { tick } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';

	let { columns = $bindable(), card, onChange, label = 'Board' }: KanbanProps<T> = $props();

	const uid = $props.id();
	let board: HTMLElement;
	/** The card whose menu is open. It stays open after a move, so people can press Down three times. */
	let open = $state('');
	/** The card being dragged, and where it would land. */
	let dragged = $state('');
	let landing = $state<{ column: string; at: number }>();
	/** What just happened, for screen readers. */
	let news = $state('');

	const isFull = (column: KanbanColumn<T>) => column.cards.length >= (column.limit ?? Infinity);
	const without = (column: KanbanColumn<T>, id: string) => column.cards.filter((item) => item.id !== id);
	const cardsOnPage = () => [...board.querySelectorAll<HTMLElement>('.tfe-kanban-card')];

	/** Every move comes through here. `at` counts the other cards that will be above it. */
	async function move(id: string, to: KanbanColumn<T>, at: number, pressed?: string) {
		const from = columns.find((column) => column.cards.some((item) => item.id === id))!;
		const item = from.cards.find((item) => item.id === id)!;
		const others = without(to, id);
		if (from !== to && isFull(to)) {
			news = `${to.title} is full`;
			return;
		}
		if (at < 0 || at > others.length || (from === to && at === from.cards.indexOf(item))) return;

		const before = new Map(cardsOnPage().map((el) => [el.dataset.id, el.getBoundingClientRect()]));
		columns = columns.map((column) => ({
			...column,
			cards: column === to ? [...others.slice(0, at), item, ...others.slice(at)] : without(column, id)
		}));
		news = `${to.title}, ${at + 1} of ${others.length + 1}`;
		onChange?.(columns);
		await tick();

		// Some may still be gliding from the move before.
		for (const el of cardsOnPage()) for (const last of el.getAnimations()) last.cancel();
		// Scroll first. Once a card is gliding, the browser thinks it's still in its old place.
		if (pressed) follow(id, pressed);
		for (const el of cardsOnPage()) glide(el, before.get(el.dataset.id));
	}

	/** Starts a card where it used to be, and lets it slide to where it is now. */
	function glide(el: HTMLElement, was?: DOMRect) {
		const now = el.getBoundingClientRect();
		if (!was || prefersReducedMotion.current || (was.x === now.x && was.y === now.y)) return;
		el.animate({ transform: [`translate(${was.x - now.x}px, ${was.y - now.y}px)`, 'none'] }, { duration: 250, easing: 'ease-out' });
	}

	/** Keeps the keyboard on the button that was pressed, and brings the card into view on a small screen. */
	function follow(id: string, pressed: string) {
		const el = cardsOnPage().find((el) => el.dataset.id === id);
		if (!el) return board.focus(); // Your onChange took it away, such as from a bin that empties itself.
		// In its new column, a card has no button for that column, so go back to Move.
		const button = el.querySelector<HTMLElement>(`[data-does="${pressed}"]`) ?? el.querySelector('summary')!;
		button.focus({ preventScroll: true });
		el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: prefersReducedMotion.current ? 'auto' : 'smooth' });
	}

	function arrowKeys(event: KeyboardEvent, id: string, c: number, i: number) {
		if (event.altKey || event.ctrlKey || event.metaKey) return; // Alt and an arrow is "go back" on Windows.
		const rightToLeft = getComputedStyle(board).direction === 'rtl';
		const sideways = { ArrowLeft: rightToLeft ? 1 : -1, ArrowRight: rightToLeft ? -1 : 1 }[event.key];
		const upOrDown = { ArrowUp: -1, ArrowDown: 1 }[event.key];
		if (!sideways && !upOrDown) return;
		event.preventDefault(); // Don't scroll the page as well.
		const to = columns[c + (sideways ?? 0)];
		if (to) move(id, to, upOrDown ? i + upOrDown : Math.min(i, to.cards.length), 'move');
	}

	function dragOver(event: DragEvent & { currentTarget: HTMLElement }, column: KanbanColumn<T>) {
		if (!dragged || (isFull(column) && without(column, dragged).length === column.cards.length)) return;
		event.preventDefault(); // This is how a page says "yes, you can drop it here".
		const others = [...event.currentTarget.querySelectorAll<HTMLElement>('.tfe-kanban-card')].filter((el) => el.dataset.id !== dragged);
		const above = others.filter((el) => {
			const { top, height } = el.getBoundingClientRect();
			return top + height / 2 < event.clientY;
		});
		landing = { column: column.id, at: above.length };
	}

	function drop(event: DragEvent, column: KanbanColumn<T>) {
		if (!dragged || !landing) return;
		event.preventDefault();
		move(dragged, column, landing.at);
		stopDragging();
	}

	function stopDragging() {
		dragged = '';
		landing = undefined;
	}
</script>

<!-- Wipes the landing line each time the mouse moves. The column under the mouse then draws it again. -->
<svelte:window ondragovercapture={() => (landing = undefined)} />

<div class="board" role="group" aria-label={label} tabindex="-1" bind:this={board}>
	{#each columns as column, c (column.id)}
		<section
			class={['column', { last: landing?.column === column.id && landing.at === without(column, dragged).length }]}
			aria-labelledby="{uid}-{c}"
			ondragover={(event) => dragOver(event, column)}
			ondrop={(event) => drop(event, column)}
		>
			<h3 id="{uid}-{c}">
				{column.title}
				<span class="count">{column.cards.length}{column.limit === undefined ? '' : ` of ${column.limit}`}</span>
			</h3>
			<ul role="list">
				{#each column.cards as item, i (item.id)}
					<li
						class={['tfe-kanban-card', { dragged: dragged === item.id, next: landing?.column === column.id && without(column, dragged)[landing.at] === item }]}
						data-id={item.id}
						draggable="true"
						onpointerdown={(event) => {
							// In a box to type in, dragging should select the words, not pick up the card.
							const typing = (event.target as Element).closest('input, textarea, select, [contenteditable]');
							event.currentTarget.draggable = !typing;
						}}
						ondragstart={(event) => {
							dragged = item.id;
							event.dataTransfer?.setData('text/plain', item.id); // Firefox won't start without this.
						}}
						ondragend={stopDragging}
					>
						<div id="{uid}-{c}-{i}">{@render card(item, column)}</div>
						<details
							open={open === item.id}
							ontoggle={(event) => {
								if (event.currentTarget.open) open = item.id;
								else if (open === item.id) open = '';
							}}
						>
							<summary
								id="{uid}-{c}-{i}-move"
								aria-labelledby="{uid}-{c}-{i}-move {uid}-{c}-{i}"
								data-does="move"
								onkeydown={(event) => arrowKeys(event, item.id, c, i)}>Move</summary
							>
							<!-- aria-disabled looks and sounds switched off, but keeps the keyboard's place. -->
							<div class="menu">
								<button type="button" data-does="up" aria-disabled={i === 0} onclick={() => move(item.id, column, i - 1, 'up')}>
									<span aria-hidden="true">↑</span> Up
								</button>
								<button
									type="button"
									data-does="down"
									aria-disabled={i === column.cards.length - 1}
									onclick={() => move(item.id, column, i + 1, 'down')}
								>
									<span aria-hidden="true">↓</span> Down
								</button>
								{#each columns.filter((other) => other !== column) as other (other.id)}
									<button
										type="button"
										aria-disabled={isFull(other)}
										onclick={() => move(item.id, other, Math.min(i, other.cards.length), 'move')}
									>
										{other.title}{isFull(other) ? ' (full)' : ''}
									</button>
								{/each}
							</div>
						</details>
					</li>
				{:else}
					<li class="nothing">Nothing here</li>
				{/each}
			</ul>
		</section>
	{/each}
	<p class="news" role="status">{news}</p>
</div>

<style>
	/* Follows the page's light or dark theme, or the computer's if the page hasn't said. */
	.board {
		color-scheme: light dark;
		position: relative; /* Keeps the hidden words below inside it. */
		display: flex;
		align-items: flex-start;
		gap: 1rem;
		box-sizing: border-box;
		width: 100%;
		padding: 0.25rem;
		overflow-x: auto;
		color: var(--ink, light-dark(#1c1d22, #eceef4));
	}
	:global([data-theme='light']) .board {
		color-scheme: light;
	}
	:global([data-theme='dark']) .board {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .board {
		color-scheme: light;
	}

	/* They share a wide screen. On a phone they keep their width, and the board scrolls. */
	.column {
		flex: 1 0 min(14rem, 85%);
		box-sizing: border-box;
		min-width: 0;
		padding: 0.75rem;
		border-radius: 0.75rem;
		background: var(--column, light-dark(#eceef3, #1b1d24));
	}
	h3 {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		margin: 0 0 0.75rem;
		color: inherit;
		font-size: 1rem;
		font-weight: 700;
	}
	.count {
		color: var(--quiet, light-dark(#555a66, #a9afbd));
		font-weight: 400;
	}

	ul {
		display: grid;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.tfe-kanban-card {
		position: relative;
		padding: 0.75rem;
		border: 1px solid var(--line, light-dark(#d5d8e0, #3a3e4a));
		border-radius: 0.5rem;
		background: var(--paper, light-dark(#ffffff, #272a33));
		overflow-wrap: anywhere;
		cursor: grab;
	}
	.dragged {
		opacity: 0.4;
	}
	.nothing {
		padding: 0.75rem;
		color: var(--quiet, light-dark(#555a66, #a9afbd));
	}

	/* A line where the card will land: above the next card, or under the last one. */
	.next::before,
	.last ul::after {
		content: '';
		border-top: 3px solid;
	}
	.next::before {
		position: absolute;
		inset: calc(-0.25rem - 3px) 0 auto;
	}

	summary {
		width: fit-content;
		margin-top: 0.25rem;
		padding: 0.25rem 0;
		color: var(--quiet, light-dark(#555a66, #a9afbd));
		font-size: 0.875rem;
		cursor: pointer;
	}
	.menu {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
		padding-top: 0.25rem;
	}
	button {
		padding: 0.375rem 0.625rem;
		border: 1px solid var(--line, light-dark(#d5d8e0, #3a3e4a));
		border-radius: 0.375rem;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 0.875rem;
		cursor: pointer;
	}
	button[aria-disabled='true'] {
		border-style: dashed;
		color: var(--quiet, light-dark(#555a66, #a9afbd));
		cursor: not-allowed;
	}
	summary:focus-visible,
	button:focus-visible {
		outline: 3px solid;
		outline-offset: 2px;
	}
	.board:focus-visible {
		outline: 3px solid;
		outline-offset: -3px;
	}
	@media (hover: hover) {
		button:not([aria-disabled='true']):hover {
			background: var(--column, light-dark(#eceef3, #1b1d24));
		}
	}
	/* Big enough for a thumb. */
	@media (pointer: coarse) {
		summary,
		button {
			min-width: 2.75rem;
			min-height: 2.75rem;
			box-sizing: border-box;
		}
		summary {
			padding: 0.75rem 0.5rem 0.75rem 0;
		}
	}

	.news {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
