<!--
  SplitFlap — a station departures board. When the words change, each letter
  flips round until it reaches the right one.

  The words are ordinary text for screen readers, search engines and copying.
  The flaps are a picture of them. With less motion, the letters just change.

  No dependencies beyond Svelte 5.
  Start with <SplitFlap value="PARIS" />, then change the value.
-->
<script lang="ts" module>
	export interface SplitFlapProps {
		/** The words on the board. Letters are shown as capitals. */
		value: string;
		/** How long each flip takes, in milliseconds. */
		flipTime?: number;
	}

	const DIGITS = '0123456789';
	const LETTERS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:!?-+/';
	/** Long trips skip ahead, so the board never falls behind a clock. */
	const MOST_FLIPS = 12;

	/** The letters to flip through on the way from one to another. */
	export function route(from: string, to: string) {
		// Clocks and counters go straight from 9 to 0.
		const reel = DIGITS.includes(from) && DIGITS.includes(to) ? DIGITS : LETTERS;
		const start = reel.indexOf(from);
		const end = reel.indexOf(to);
		if (start === -1 || end === -1) return [to]; // An accent or an emoji takes one flip.
		// Twice round the reel, so there's always a way forward.
		const letters = [...(reel + reel).slice(start + 1, end > start ? end + 1 : end + reel.length + 1)];
		return letters.slice(-MOST_FLIPS);
	}

	/** Splits words into letters, keeping each emoji whole. */
	function split(words: string) {
		if (!('Segmenter' in Intl)) return Array.from(words); // For older browsers.
		return Array.from(new Intl.Segmenter().segment(words), (part) => part.segment);
	}
</script>

<script lang="ts">
	import { untrack } from 'svelte';

	let { value, flipTime = 90 }: SplitFlapProps = $props();

	const letters = $derived(split(value.toUpperCase()));

	/** What each flap shows now, and what it showed before its last flip. */
	let flaps = $state(untrack(() => letters.map((letter) => ({ now: letter, before: letter }))));

	$effect(() => {
		// Carry on from whatever is showing. Extra flaps start blank.
		const showing = untrack(() => letters.map((_, i) => flaps[i]?.now ?? ' '));
		flaps = showing.map((letter) => ({ now: letter, before: letter }));

		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			flaps = letters.map((letter) => ({ now: letter, before: letter }));
			return;
		}

		let waiting = 0;
		const routes = letters.map((letter, i) => {
			if (letter === showing[i]) return [];
			// Each one starts a flip after the last, so the change ripples along.
			return [...Array(waiting++).fill(showing[i]), ...route(showing[i], letter)];
		});

		function flip() {
			routes.forEach((route, i) => {
				const next = route.shift();
				if (next !== undefined && next !== flaps[i].now) flaps[i] = { now: next, before: flaps[i].now };
			});
			if (routes.every((route) => !route.length)) clearInterval(timer);
		}
		const timer = setInterval(flip, flipTime);
		return () => clearInterval(timer);
	});
</script>

<!-- Half a flap. The letter is drawn whole, and the box shows only its top or bottom. -->
{#snippet half(letter: string, top: number)}
	<svg y={top} width="72" height="50" viewBox="0 {top} 72 50">
		<rect width="72" height="100" rx="8" />
		{#if top}<rect class="shade" width="72" height="100" rx="8" />{/if}
		<text x="36" y="77">{letter}</text>
	</svg>
{/snippet}

<span class="board" style:--flip-time="{flipTime}ms">
	<span class="words">{value}</span>
	{#each flaps as { now, before }, i (i)}
		<svg class="flap" viewBox="0 0 72 100" aria-hidden="true">
			{@render half(now, 0)}
			{@render half(before, 50)}
			{#if now !== before}
				<!-- A new letter makes new flaps, which starts the animation again. -->
				{#key now}
					<g class="falling">{@render half(before, 0)}</g>
					<g class="landing">{@render half(now, 50)}</g>
				{/key}
			{/if}
			<path d="M0 50h72" />
		</svg>
	{/each}
</span>

<style>
	.board {
		position: relative;
		display: inline-flex;
		gap: 0.06em;
		max-width: 100%;
		min-width: 0;
		vertical-align: middle;
	}

	/* Each flap follows the size of the text around it, and shrinks if there isn't room. */
	.flap {
		flex: 0 1 0.72em;
		width: 0.72em;
		min-width: 0;
		height: auto;
		aspect-ratio: 72 / 100;
		user-select: none;
		-webkit-user-select: none;
	}

	/* Hidden from sight, but not from screen readers. */
	.words {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: pre;
	}

	rect {
		fill: var(--flap-color, #3a414e);
	}

	/* The lower half catches a little less light. */
	.shade {
		fill: #000000;
		opacity: 0.2;
	}

	text {
		fill: var(--flap-text, #f8fafc);
		font: 700 76px ui-monospace, Menlo, Consolas, monospace;
		text-anchor: middle;
	}

	/* The hinge. */
	path {
		stroke: #000000;
		stroke-width: 2;
	}

	/* The old top half falls, then the new bottom half lands. */
	.falling,
	.landing {
		transform-origin: 0 50px;
		animation: fall calc(var(--flip-time) / 2) ease-in both;
	}

	.landing {
		animation: land calc(var(--flip-time) / 2) calc(var(--flip-time) / 2) ease-out both;
	}

	@keyframes fall {
		to {
			transform: scaleY(0);
		}
	}

	@keyframes land {
		from {
			transform: scaleY(0);
		}
	}
</style>
