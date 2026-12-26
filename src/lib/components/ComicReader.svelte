<!--
  ComicReader — read a comic one panel at a time, with a camera that glides around the page.

  Start with:
    <ComicReader title="My comic">
      <img src="/one.png" alt="A cat looks up at the moon." />
      <img src="/two.png" alt="The moon winks." />
    </ComicReader>

  Everything directly inside is a panel. The page is a grid, six columns wide.
  A panel takes three of them, so two fit side by side. To change that,
  give it style="grid-column: span 6" for a full row, or span 2 for a third.

  Size any words in cqi (a hundredth of the page's width) and they'll grow with the zoom.

  The whole page is there from the start, so it can be read without JavaScript.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface ComicReaderProps {
		/** The panels, in reading order. */
		children: Snippet;
		/** The comic's name, for screen readers. */
		title?: string;
		/** Which panel is showing, counting from 0. -1 is the whole page. */
		panel?: number;
		class?: string;
	}
</script>

<script lang="ts">
	import { onMount, tick } from 'svelte';

	let { children, title = 'Comic', panel = $bindable(-1), class: className = '' }: ComicReaderProps = $props();

	let comic: HTMLElement;
	let page: HTMLElement;
	let frame: HTMLElement;
	let width = $state(0);
	let pageHeight = $state(0);
	let screen = $state(0); // how tall the browser window is
	let count = $state(0);
	let swipeStart = 0;

	onMount(() => {
		// Panels can be added or taken away later.
		const observer = new MutationObserver(() => (count = page.children.length));
		observer.observe(page, { childList: true });
		count = page.children.length;
		return () => observer.disconnect();
	});

	const last = $derived(count - 1);

	// If the panel we're on is taken away, show the whole page.
	$effect(() => {
		if (panel >= count) panel = -1;
	});

	const reading = $derived.by(() => (count && width && pageHeight ? (page.children[panel] as HTMLElement | undefined) : undefined));

	/** While reading, the window is 3 by 2, or taller for a tall panel, but never taller than the screen can show.
	    Otherwise it fits the page. */
	const height = $derived.by(() => {
		if (!reading) return pageHeight;
		const ideal = Math.max(width / 1.5, Math.min(pageHeight, (width * reading.offsetHeight) / reading.offsetWidth));
		if (!screen) return ideal;
		// What's left after the gap we keep at the top, the buttons above the window, and its border.
		const above = frame.getBoundingClientRect().top - comic.getBoundingClientRect().top;
		const room = screen - parseFloat(getComputedStyle(comic).scrollMarginTop) - above - frame.offsetWidth + width;
		return Math.min(ideal, Math.floor(room));
	});

	/** Zooms in until the panel nearly fills the window, then slides it to the middle. */
	const camera = $derived.by(() => {
		const target = reading;
		if (!target) return 'none';
		const zoom = Math.min(width / target.offsetWidth, height / target.offsetHeight) * 0.985;
		const x = width / 2 - (target.offsetLeft + target.offsetWidth / 2) * zoom;
		const y = height / 2 - (target.offsetTop + target.offsetHeight / 2) * zoom;
		return `translate(${x}px, ${y}px) scale(${zoom})`;
	});

	// Fade the panels we're not reading.
	$effect(() => {
		for (let i = 0; i < count; i++) page.children[i].toggleAttribute('data-faded', panel >= 0 && i !== panel);
	});

	/** Moves on or back. Before the first panel, and after the last, is the whole page. */
	function turn(step: 1 | -1) {
		const next = panel + step;
		panel = next > last ? -1 : next < -1 ? last : next;
		keepInView();
	}

	/** Brings the comic on screen if the window is about to be partly out of sight. */
	async function keepInView() {
		await tick(); // so we know how tall the window is going to be
		if (panel < 0) return;
		const top = frame.getBoundingClientRect().top;
		if (top < 0 || top + height > window.innerHeight) comic.scrollIntoView({ block: 'start' });
	}

	/** Goes to the panel that was tapped, or that Tab has reached. */
	function goTo(event: Event) {
		const index = [...page.children].findIndex((child) => child.contains(event.target as Node));
		if (index < 0) return;
		panel = index;
		keepInView();
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.target instanceof Element && event.target.closest('input, textarea, select')) return;
		if (event.altKey || event.ctrlKey || event.metaKey) return; // the browser's own shortcuts, such as Back
		if (event.key === 'ArrowRight') turn(1);
		else if (event.key === 'ArrowLeft') turn(-1);
		else if (event.key === 'Escape') panel = -1;
		else return;
		event.preventDefault();
	}

	function onpointerup(event: PointerEvent) {
		const moved = event.clientX - swipeStart;
		if (event.pointerType === 'touch' && Math.abs(moved) > 40) turn(moved < 0 ? 1 : -1);
		else if (event.button === 0) goTo(event);
	}
</script>

<svelte:window bind:innerHeight={screen} />

<!-- The buttons below do everything the keys, taps and swipes do.
     Safari doesn't focus a button you click, so tabindex lets the comic take focus instead. Then the keys still work. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div bind:this={comic} class={['tfe-comic', className]} role="group" aria-label={title} tabindex="-1" {onkeydown}>
	<!-- The buttons come first, so they stay put while the window below changes height. -->
	<div class="tfe-comic-controls">
		<button type="button" onclick={() => turn(-1)} aria-label="Back">←</button>
		<p role="status">{panel < 0 ? 'Whole page' : `Panel ${panel + 1} of ${count}`}</p>
		<button type="button" onclick={() => turn(1)} aria-label="Next">→</button>
		<button type="button" class="tfe-comic-where" onclick={() => {
				panel = panel < 0 ? 0 : -1;
				keepInView();
			}}>
			{panel < 0 ? 'Start reading' : 'See whole page'}
		</button>
	</div>

	<div
		class={['tfe-comic-window', panel >= 0 && 'tfe-comic-reading']}
		style:height={height ? `${height}px` : null}
		bind:this={frame}
		bind:clientWidth={width}
		role="presentation"
		onpointerdown={(event) => (swipeStart = event.clientX)}
		{onpointerup}
	>
		<div
			bind:this={page}
			class="tfe-comic-page"
			bind:offsetHeight={pageHeight}
			role="presentation"
			style:transform={camera}
			onfocusin={goTo}
		>
			{@render children()}
		</div>
	</div>
</div>

<style>
	.tfe-comic {
		width: 100%; /* Without this, it has no width at all in a flex row. */
		--ink: var(--comic-ink, #16130f);
		--paper: var(--comic-paper, #fffaf0);
		color: var(--ink);
		scroll-margin-block-start: var(--comic-scroll-margin, 5rem); /* clear of a header stuck to the top */
	}

	.tfe-comic:focus {
		outline: none; /* only a click can focus this, so there's nothing to point out */
	}

	.tfe-comic-window {
		container-type: inline-size; /* makes 1cqi a hundredth of the page's width */
		overflow: clip; /* unlike hidden, this can't be scrolled out of place */
		border: 3px solid var(--ink);
		border-radius: 6px;
		background: var(--paper);
		touch-action: pan-y pinch-zoom; /* up and down still scrolls the page */
		box-sizing: content-box; /* so the height we set is the room inside the border */
		transition:
			height 0.9s cubic-bezier(0.6, 0, 0.2, 1),
			background-color 0.9s;
	}

	/* The lights go down while you read. */
	.tfe-comic-reading {
		background: var(--ink);
	}

	.tfe-comic-page {
		position: relative; /* panels are measured from here */
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 1.6cqi;
		padding: 1.6cqi;
		transform-origin: 0 0;
		transition: transform 0.9s cubic-bezier(0.6, 0, 0.2, 1);
		touch-action: pan-y pinch-zoom; /* up and down still scrolls the page */
		cursor: zoom-in;
	}

	/* :where() lets your own CSS win, so any panel can choose its width. */
	:where(.tfe-comic-page) > :global(:where(*)) {
		grid-column: span 3;
		min-inline-size: 0;
		inline-size: 100%;
		margin: 0;
		transition: opacity 0.6s;
	}

	.tfe-comic-page > :global([data-faded]) {
		opacity: 0.08;
	}

	.tfe-comic-controls {
		display: grid;
		grid-template-columns: auto minmax(0, 8rem) auto; /* a fixed middle stops the arrows moving when the words change */
		place-content: center;
		place-items: center;
		gap: 0.5rem;
		margin-block-end: 0.75rem;
	}

	button {
		min-inline-size: 44px; /* big enough for a thumb */
		min-block-size: 44px;
		padding: 0;
		border: 2px solid var(--ink);
		border-radius: 999px;
		background: var(--paper);
		color: var(--ink);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.tfe-comic-where {
		grid-column: 1 / -1;
		padding: 0.25rem 1rem;
	}

	/* Only with a mouse: a phone would leave it lit after a tap. */
	@media (hover: hover) {
		button:hover {
			background: var(--ink);
			color: var(--paper);
		}
	}

	button:focus-visible {
		outline: 3px solid #2f80ff;
		outline-offset: 2px;
	}

	.tfe-comic-controls p {
		margin: 0;
		color: var(--comic-count, inherit);
		font-size: 0.85rem;
		text-align: center;
	}

	/* A phone held sideways has no height to spare, so the buttons share one row. */
	@media (max-height: 32rem) {
		.tfe-comic-controls {
			grid-template-columns: auto minmax(0, 8rem) auto auto;
		}

		.tfe-comic-where {
			grid-column: auto;
		}
	}

	/* The camera cuts from panel to panel instead of gliding. */
	@media (prefers-reduced-motion: reduce) {
		.tfe-comic-window,
		.tfe-comic-page,
		.tfe-comic-page > :global(*) {
			transition: none;
		}
	}
</style>
