<!--
  ScratchToReveal — a scratch card. Rub off the coating to see what's underneath.
  Once half of it is gone, the rest fades away.

  Not everyone can scratch, so there's always a button as well.

  This is a bit of fun, not security. What's underneath is already in the page,
  and anyone can find it. Never use it to hide something private.

  Without JavaScript there's no coating. If the script fails to load, the
  coating lifts off by itself after ten seconds.

  No dependencies beyond Svelte 5.
  Start with <ScratchToReveal>You've won a biscuit</ScratchToReveal>.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface ScratchToRevealProps {
		/** What's under the coating. */
		children: Snippet;
		/** Whether the coating has gone. Use bind:open to follow it. For a new card, use {#key}. */
		open?: boolean;
		/** The words on the coating. They fade as soon as someone starts to scratch. */
		label?: string;
		/** The button for people who can't scratch, or would rather not. */
		buttonLabel?: string;
		/** Colour of the coating. The words on it are dark, so pick a light one. */
		color?: string;
		/** How wide each scratch is, in pixels. */
		brush?: number;
	}

	interface Point {
		x: number;
		y: number;
	}

	/** Dots spread evenly over the card, from 0 to 1 each way. Scratching ticks them off. */
	const DOTS: Point[] = Array.from({ length: 144 }, (_, i) => ({ x: ((i % 12) + 0.5) / 12, y: (Math.floor(i / 12) + 0.5) / 12 }));
	/** The share of dots to scratch off before the rest of the coating goes. */
	const ENOUGH = 0.5;

	/** How far a dot is from the nearest part of a straight line. */
	export function distanceToLine(dot: Point, from: Point, to: Point) {
		const line = { x: to.x - from.x, y: to.y - from.y };
		const length = line.x ** 2 + line.y ** 2;
		// How far along the line the nearest part is: 0 is the start, and 1 is the end.
		const along = length && Math.min(1, Math.max(0, ((dot.x - from.x) * line.x + (dot.y - from.y) * line.y) / length));
		return Math.hypot(dot.x - from.x - along * line.x, dot.y - from.y - along * line.y);
	}
</script>

<script lang="ts">
	import { onMount, tick } from 'svelte';

	let {
		children,
		open = $bindable(false),
		label = 'Scratch here',
		buttonLabel = 'Show me',
		color = '#b8c0cc',
		brush = 44
	}: ScratchToRevealProps = $props();

	const id = $props.id();
	let content: HTMLElement;
	let cover: HTMLElement;

	let ready = $state(false);
	/** Everything scratched so far, as one SVG path. */
	let scratches = $state('');
	let dotsLeft = DOTS;
	/** Where the scratch has got to. Empty when nobody is scratching. */
	let last: Point | undefined;
	/** How things were before this scratch, in case it has to be undone. */
	let before = { scratches: '', dotsLeft: DOTS };

	onMount(() => {
		// If this script took so long that the coating lifted by itself, leave it off.
		if (getComputedStyle(cover).opacity === '0') open = true;
		ready = true;
	});

	// A card that's covered again gets a fresh coating.
	$effect(() => {
		if (open) return;
		scratches = '';
		dotsLeft = DOTS;
		last = undefined;
	});

	function start(event: PointerEvent & { currentTarget: Element }) {
		if (event.button !== 0 || !event.isPrimary) return; // Ignore a right-click, or a second finger.
		event.currentTarget.setPointerCapture(event.pointerId); // Keeps going outside the card.
		const box = cover.getBoundingClientRect();
		last = { x: event.clientX - box.x, y: event.clientY - box.y };
		before = { scratches, dotsLeft };
	}

	function scratch(event: PointerEvent) {
		if (!last || !event.isPrimary) return;
		if (event.buttons !== 1) return stop(); // Let go where we couldn't see it.
		const box = cover.getBoundingClientRect();
		const from = last;
		const to = { x: event.clientX - box.x, y: event.clientY - box.y };
		scratches += `M${from.x} ${from.y}L${to.x} ${to.y}`;
		dotsLeft = dotsLeft.filter((dot) => distanceToLine({ x: dot.x * box.width, y: dot.y * box.height }, from, to) > brush / 2);
		last = to;
	}

	function finish() {
		if (last && dotsLeft.length <= DOTS.length * (1 - ENOUGH)) open = true;
		stop();
	}

	function stop() {
		last = undefined;
	}

	/** The browser took over, because the finger moved up or down to scroll. */
	function undo() {
		if (last) ({ scratches, dotsLeft } = before);
		stop();
	}

	async function press() {
		open = true;
		await tick(); // Let Svelte unlock the content first.
		content.focus({ preventScroll: true }); // The button is going, so move on to what it showed.
	}
</script>

<svelte:window onblur={stop} />

<div class={['tfe-scratch-card', { open, ready }]}>
	<div bind:this={content} class="content" tabindex="-1" inert={ready && !open}>
		{@render children()}
	</div>

	<div bind:this={cover} class="cover" inert={open}>
		<svg
			class="coating"
			aria-hidden="true"
			role="presentation"
			onpointerdown={start}
			onpointermove={scratch}
			onpointerup={finish}
			onpointercancel={undo}
		>
			<linearGradient id="{id}-shine" x2="1" y2="1">
				<stop offset="0.2" stop-color="white" stop-opacity="0" />
				<stop offset="0.45" stop-color="white" stop-opacity="0.55" />
				<stop offset="0.7" stop-color="white" stop-opacity="0" />
			</linearGradient>
			<!-- White parts of a mask show, and black parts are cut away. -->
			<mask id="{id}-mask">
				<rect width="100%" height="100%" fill="white" />
				<path d={scratches} stroke-width={brush} />
			</mask>
			<g mask="url(#{id}-mask)">
				<rect width="100%" height="100%" fill={color} />
				<rect width="100%" height="100%" fill="url(#{id}-shine)" />
			</g>
		</svg>
		<!-- Screen readers skip this, because the button is their way in. -->
		<p class={{ faded: scratches }} aria-hidden="true">
			{label}
			<svg class="arrow" viewBox="0 0 40 12"><path d="M7 1 2 6l5 5M2 6h36M33 1l5 5-5 5" /></svg>
		</p>
		<button type="button" onclick={press}>{buttonLabel}</button>
	</div>
</div>

<style>
	/* The coating and the content share one space, so the card always has room for both. */
	.tfe-scratch-card {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		isolation: isolate; /* Keeps the coating from covering anything outside the card. */
		border-radius: inherit; /* Inside a rounded box, the coating is rounded too. */
	}

	.content,
	.cover {
		grid-area: 1 / 1;
		min-width: 0;
	}

	.content:focus-visible {
		outline-offset: -3px;
	}

	.cover {
		position: relative;
		z-index: 1;
		display: grid;
		grid-template: 1fr auto / minmax(0, 1fr);
		min-height: 8rem;
		overflow: clip;
		border-radius: inherit;
	}

	.coating {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		cursor: grab;
		touch-action: pan-y; /* Moving a finger sideways scratches. Up or down still scrolls the page. */
		user-select: none;
		-webkit-user-select: none;
	}

	mask path {
		fill: none;
		stroke: black;
		stroke-linecap: round;
	}

	p {
		position: relative; /* Above the coating, but touches go straight through it. */
		place-self: center;
		margin: 0;
		padding: 1rem 1rem 0;
		color: #1f2937;
		font-size: 1.25rem;
		font-weight: 700;
		line-height: 1.3;
		text-align: center;
		overflow-wrap: anywhere;
		pointer-events: none;
		transition: opacity 0.2s;
	}

	.faded {
		opacity: 0;
	}

	/* Points both ways, because on a phone only a sideways scratch works. */
	.arrow {
		display: block;
		width: 2.5rem;
		margin: 0.375rem auto 0;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
	}

	button {
		position: relative; /* Above the coating. */
		place-self: end center;
		box-sizing: border-box;
		max-width: calc(100% - 1.5rem);
		margin: 0.75rem;
		padding: 0.5rem 0.875rem;
		border: 1px solid #1f2937;
		border-radius: 0.5rem;
		background: #ffffff;
		color: #1f2937;
		font: inherit;
		font-size: 0.875rem;
		overflow-wrap: anywhere;
		cursor: pointer;
	}

	button:focus-visible {
		outline: 3px solid #1f2937;
		outline-offset: 3px;
	}

	.open .cover {
		visibility: hidden;
		opacity: 0;
	}

	@media (prefers-reduced-motion: no-preference) {
		.open .cover {
			transition: 0.6s;
			transition-property: opacity, visibility; /* It stays visible until the end. */
		}
	}

	/* Until the script is ready, nobody can scratch. After ten seconds, the coating lifts by itself. */
	.tfe-scratch-card:not(.ready) .cover {
		animation: lift 0s 10s forwards;
	}

	@keyframes lift {
		to {
			opacity: 0; /* The script checks for this. */
			visibility: hidden;
		}
	}

	/* Without JavaScript nobody could scratch it, so don't show it. */
	@media (scripting: none) {
		.cover {
			display: none;
		}
	}
</style>
