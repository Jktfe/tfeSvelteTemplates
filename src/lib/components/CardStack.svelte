<!--
  CardStack — a hand of photo prints you can peek at and pick up.
  Start with <CardStack {cards} />, where each card can have an image URL, title and caption (content).
  Hover or focus to peek; activate a print to read its caption. Captions are plain text.
  Svelte 5 only. Previous/Next, arrows and touch swipes browse; Escape puts the print back.
-->
<script lang="ts" module>
	interface PrintCard {
		image?: string;
		title?: string;
		content?: string;
	}

	export interface CardStackProps {
		cards?: PrintCard[];
		cardWidth?: number;
		cardHeight?: number;
		stackDirection?: 'ltr' | 'rtl';
	}
</script>

<script lang="ts">
	let { cards = [], cardWidth = 300, cardHeight = 400, stackDirection = 'ltr' }: CardStackProps =
		$props();

	// The print someone picked up, or null while they are all in the fan.
	let picked = $state<number | null>(null);
	let hovered = $state<number | null>(null);
	let focused = $state(0);
	let thrown = $state<number[]>([]); // prints flying back into the fan
	// The picked index, if it is still in range after `cards` changes.
	const selected = $derived(picked !== null && picked < cards.length ? picked : null);
	const front = $derived(selected ?? 0);
	// A fan that opens to the left also reverses the arrow keys and swipes.
	const direction = $derived(stackDirection === 'rtl' ? -1 : 1);
	const id = $props.id();

	// Plain variables: nothing on screen changes when these do.
	let touchStart: { id: number; x: number; y: number } | null = null;
	let swiped = false;
	let clickPoint: { x: number; y: number } | null = null;

	function wrap(index: number) {
		return (index + cards.length) % cards.length;
	}

	function pick(index: number | null) {
		hovered = null;
		thrown = thrown.filter((print) => print !== index); // picking one up catches it
		// Moving on throws the front print. With only one, there is nowhere to move on to.
		if (index !== null && index !== front && index === wrap(front + 1)) thrown.push(front);
		picked = index;
	}

	function trackPeek(event: PointerEvent, index: number) {
		if (event.pointerType !== 'mouse') return;
		// Rotating the stack puts a different print beneath the cursor. Wait for
		// real pointer movement before allowing it to cover the one just picked.
		if (clickPoint?.x === event.clientX && clickPoint.y === event.clientY) return;
		clickPoint = null;
		hovered = index;
	}

	function handleKeys(event: KeyboardEvent & { currentTarget: HTMLButtonElement }, index: number) {
		if (event.key === 'Escape' && selected !== null) {
			event.preventDefault();
			event.stopPropagation();
			pick(null);
		} else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
			event.preventDefault();
			const step = event.key === 'ArrowRight' ? 1 : -1;
			const next = wrap(index + step * direction);
			pick(next);
			// Follow the new print, not its old spot in the fan. Keep the page in place.
			event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-print="${next}"]`)?.focus({ preventScroll: true });
		}
	}

	function startTouch(event: PointerEvent) {
		if (!event.isPrimary) return;
		swiped = false;
		if (event.pointerType === 'touch') {
			touchStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
		}
	}

	function endTouch(event: PointerEvent) {
		if (touchStart?.id !== event.pointerId) return;
		const dx = event.clientX - touchStart.x;
		const dy = event.clientY - touchStart.y;
		touchStart = null;
		// Under 44px is a tap, and a mostly vertical move is the page scrolling.
		if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
		swiped = true;
		pick(wrap(front - Math.sign(dx) * direction));
	}

	function activate(event: MouseEvent, index: number) {
		// Touch browsers can send a click after pointerup, even after a swipe.
		// `detail` counts pointer clicks, so it is 0 when Enter or Space was pressed.
		if (swiped && event.detail > 0) return;
		if (event.detail > 0) clickPoint = { x: event.clientX, y: event.clientY };
		pick(selected === index ? null : index);
	}
</script>

{#if cards.length}
	<section class="stack-container" aria-label="Card stack">
		<div
			class="cards-wrapper"
			dir={stackDirection}
			style:--width={`${Math.max(1, cardWidth)}px`}
			style:--shape={`${Math.max(1, cardWidth)} / ${Math.max(1, cardHeight)}`}
			style:--count={cards.length}
			style:--mouse-slot={hovered === null ? undefined : wrap(hovered - front)}
			style:--focus-slot={wrap(focused - front)}
		>
			{#each cards as card, index (index)}
				<!-- Slot zero is the front. Each later slot peeks out from underneath it. -->
				<button
					type="button"
					class={['card-hit-area', index === front && 'front', hovered === index && 'peeking', thrown.includes(index) && 'thrown']}
					onanimationend={() => (thrown = thrown.filter((print) => print !== index))}
					style:--slot={wrap(index - front)}
					data-print={index}
					aria-label={`Card ${index + 1} of ${cards.length}: ${card.title || 'Untitled'}`}
					aria-pressed={selected === index}
					aria-describedby={`${id}-keys${selected === index ? ` ${id}-caption` : ''}`}
					onclick={(event) => activate(event, index)}
					onkeydown={(event) => handleKeys(event, index)}
					onfocus={() => (focused = index)}
					onpointermove={(event) => trackPeek(event, index)}
					onpointerleave={() => { if (hovered === index) hovered = null; }}
					onpointerdown={startTouch}
					onpointerup={endTouch}
					onpointercancel={() => (touchStart = null)}
				>
					<span class="card-wrapper" aria-hidden="true">
						<span class="photo">
							{#if card.image}
								<img src={card.image} alt="" class="card-image" draggable="false" />
							{/if}
						</span>
						<span class="card-title">{card.title || 'Untitled'}</span>
					</span>
				</button>
			{/each}
		</div>

		<p class="sr-only" id={`${id}-keys`}>Use the arrow keys to browse. Escape puts a print back.</p>
		<div class="readout">
			<span class="counter" aria-live="polite">{front + 1} of {cards.length}</span>
			<p id={`${id}-caption`} class="caption" aria-live="polite">
				{#if selected !== null}
					{cards[selected].content || 'No caption for this print.'}
				{:else}
					<span class="pointer-hint">Hover to peek. Click to pick up.</span>
					<span class="swipe-hint">{cards.length > 1 ? 'Tap to pick up. Swipe to browse.' : 'Tap to pick up.'}</span>
				{/if}
			</p>
		</div>
		{#if cards.length > 1}
			<div class="browse" role="group" aria-label="Browse prints">
				<button type="button" onclick={() => pick(wrap(front - 1))}>Previous</button>
				<button type="button" onclick={() => pick(wrap(front + 1))}>Next</button>
			</div>
		{/if}
	</section>
{/if}

<style>
	.stack-container {
		position: relative; /* Keeps the words for screen readers from escaping when this is in a box that scrolls. */
		container-type: inline-size;
		width: 100%; /* Without this, it has no width at all in a flex row. */
		color: var(--cardstack-text, light-dark(#303745, #e1e3e7));
		color-scheme: light dark;
	}

	/* Follow an explicit host theme; otherwise light-dark() follows the OS. */
	:global([data-theme='light']) .stack-container { color-scheme: light; }
	:global([data-theme='dark']) .stack-container { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .stack-container { color-scheme: light; }

	.cards-wrapper {
		/* Share the available width between one full print and the edges behind it.
		   1cqi is 1% of the component's width.
		   --peek: how much of each covered print shows. For a tighter fan, lower its 60px.
		   --room: the width left after the side margins.
		   --frame: the width of one print. */
		--edges: calc(var(--count) - 1);
		--nudge: min(14px, 2cqi);
		--room: max(1px, 100cqi - 16px - 2 * var(--nudge));
		--fan-dir: 1;
		--peek: min(clamp(24px, 7cqi, 60px), calc(var(--room) * .37 / max(1, var(--edges))));
		--frame: min(var(--width), calc(var(--room) - var(--edges) * var(--peek)));
		display: grid;
		grid-template-columns: var(--frame);
		inline-size: calc(var(--frame) + var(--edges) * var(--peek));
		margin-inline: auto;
		isolation: isolate;
		/* The browser still handles vertical page scroll and pinch zoom. */
		touch-action: pan-y pinch-zoom;
	}

	.cards-wrapper[dir='rtl'] { --fan-dir: -1; }

	/* Keyboard focus takes precedence if the pointer happens to be over the fan. */
	/* --preview-slot is the lifted print. Its neighbours lean away from it. */
	.cards-wrapper:has(.card-hit-area:focus-visible) {
		--preview-slot: var(--focus-slot);
	}

	.card-hit-area {
		grid-area: 1 / 1;
		position: relative;
		inset-inline-start: calc(var(--slot) * var(--peek));
		z-index: calc(var(--count) - var(--slot));
		padding: 20px 0 24px;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: start;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		transition: inset-inline-start 360ms cubic-bezier(.22, .72, .28, 1);
	}

	.card-wrapper {
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		aspect-ratio: var(--shape);
		min-block-size: 7rem;
		padding: clamp(5px, 1.2cqi, 9px);
		border: 1px solid var(--cardstack-edge, light-dark(#d5d0c8, #50545c));
		border-radius: 9px;
		box-sizing: border-box;
		background: var(--cardstack-paper, light-dark(#fffaf0, #292c33));
		box-shadow: 0 6px 16px var(--cardstack-shadow, light-dark(#251b292d, #0008));
		/* Move the paper, not the hit area, so the preview cannot chase the cursor. */
		--side: clamp(-1, var(--slot) - var(--preview-slot, var(--slot)), 1);
		--part: calc(var(--side) * var(--nudge) * var(--fan-dir));
		pointer-events: none;
		translate: var(--part) calc(min(var(--slot), 5) * 3px);
		transition: translate 260ms cubic-bezier(.22, .72, .28, 1), box-shadow 260ms;
	}

	.photo {
		display: block;
		min-inline-size: 0;
		overflow: hidden;
		border-radius: 4px;
		background: linear-gradient(145deg, #716e84, #394551);
	}

	.card-image {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.card-title {
		visibility: hidden;
		padding: .55em .18em .15em;
		font: 700 clamp(.85rem, 3cqi, 1.25rem) / 1.12 Georgia, serif;
		overflow-wrap: anywhere;
	}

	/* Covered labels stay hidden until the whole print comes forward. */
	.card-hit-area.front .card-title,
	.card-hit-area:focus-visible .card-title {
		visibility: visible;
	}

	.card-hit-area[aria-pressed='true'] .card-wrapper {
		translate: var(--part) -7px;
	}

	.card-hit-area:focus-visible {
		z-index: calc(var(--count) + 2);
		/* The ring belongs to the moving print, not the invisible button padding. */
		outline: none;
	}

	.card-hit-area:focus-visible .card-wrapper {
		outline: 3px solid var(--cardstack-focus, light-dark(#194caf, #acd3ff));
		outline-offset: 3px;
		translate: 0 -13px;
	}

	.cards-wrapper:has(.card-hit-area:not(.front):focus-visible) .front .card-title {
		visibility: hidden;
	}

	/* Hover only counts while nothing has keyboard focus, so two prints never lift at once. */
	@media (any-hover: hover) {
		.cards-wrapper:not(:has(:focus-visible)):has(.peeking) {
			--preview-slot: var(--mouse-slot);
		}

		.cards-wrapper:not(:has(:focus-visible)) .peeking {
			z-index: calc(var(--count) + 1);
		}

		.cards-wrapper:not(:has(:focus-visible)) .peeking .card-wrapper {
			translate: 0 -16px;
			box-shadow: 0 12px 19px var(--cardstack-shadow, light-dark(#251b292d, #0008));
		}

		.cards-wrapper:not(:has(:focus-visible)) .peeking .card-title {
			visibility: visible;
		}

		.cards-wrapper:not(:has(:focus-visible)):has(.peeking:not(.front)) .front .card-title {
			visibility: hidden;
		}
	}

	/* Moving on from the front print: it flies off, then tucks in at the back. */
	.thrown {
		animation: stay-on-top 450ms step-end;
	}
	.thrown .card-wrapper {
		animation: throw 450ms ease-in-out;
	}
	@keyframes stay-on-top {
		0% { z-index: calc(var(--count) + 3); }
		50% { z-index: calc(var(--count) - var(--slot)); }
	}
	@keyframes throw {
		/* Out to the side, allowing for its own slide to the back, then in underneath.
		   It fades as it passes behind, so a phone needs no room for a whole print. */
		35%, 70% { opacity: 1; }
		50% {
			opacity: 0;
			transform: translate(calc((-45% - var(--slot) * var(--peek)) * var(--fan-dir)), -8%) rotate(calc(-14deg * var(--fan-dir)));
		}
	}

	.readout {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: clamp(.55rem, 2cqi, 1rem);
		max-inline-size: 32rem;
		min-block-size: 4em;
		margin-inline: auto;
		padding: .6em .25em 0;
		border-block-start: 1px solid var(--cardstack-edge, light-dark(#d5d0c8, #50545c));
		font-size: .875rem;
		line-height: 1.45;
	}

	.counter {
		font: .85em / 1.65 ui-monospace, monospace;
		white-space: nowrap;
	}

	.browse {
		display: flex;
		justify-content: end;
		gap: .45rem;
		max-inline-size: 32rem;
		margin-inline: auto;
	}

	.browse button {
		min-block-size: 44px;
		padding-inline: .75rem;
		border: 1px solid var(--cardstack-edge, light-dark(#d5d0c8, #50545c));
		border-radius: 6px;
		background: var(--cardstack-paper, light-dark(#fffaf0, #292c33));
		color: inherit;
		font: inherit;
		font-size: .82rem;
		cursor: pointer;
	}

	.browse button:focus-visible {
		outline: 2px solid var(--cardstack-focus, light-dark(#194caf, #acd3ff));
		outline-offset: 2px;
	}

	.caption {
		margin: 0;
		overflow-wrap: anywhere;
		white-space: pre-line;
	}

	.swipe-hint { display: none; }
	@media (hover: none) {
		.swipe-hint { display: inline; }
		.pointer-hint { display: none; }
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	@media (prefers-reduced-motion: reduce) {
		.card-hit-area, .card-wrapper { transition: none; }
		.thrown, .thrown .card-wrapper { animation: none; }
	}
</style>
