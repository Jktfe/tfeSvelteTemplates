<!--
  HeavyWords — words that get heavy when you point at them. The letters near your
  pointer turn bold, and the line sags under them. Press one, and something lands on it.

  When the words come into view, a weight rolls along them once. After that they keep
  still. With less motion, they only get bolder.

  Turning bold smoothly needs a variable font. In any other, letters turn bold all at once.

  No dependencies beyond Svelte 5.
  Start with <h1><HeavyWords text="A light lunch" /></h1>
-->
<script lang="ts" module>
	export interface HeavyWordsProps {
		text: string;
		/** How far the weight spreads. 1 is as far as the words are tall. */
		reach?: number;
	}
</script>

<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';

	let { text, reach = 2.5 }: HeavyWordsProps = $props();

	/** Writing whose letters join up, such as Arabic. Cutting it into letters would make it impossible to read. */
	const joinedUp = /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Mongolian}\p{Script=Nko}]/u;

	/** Splits a word into letters, keeping each emoji whole. */
	function split(word: string) {
		if (joinedUp.test(word)) return [word];
		if (!('Segmenter' in Intl)) return Array.from(word); // For older browsers.
		return Array.from(new Intl.Segmenter().segment(word), (part) => part.segment);
	}

	// Letters stay with their word, so a line only breaks between words.
	const words = $derived(text.split(/\s+/).filter(Boolean).map(split));

	let line: HTMLElement;
	const letters = () => [...line.querySelectorAll<HTMLElement>('.tfe-heavy-letter')];

	/** Tells each letter how heavy it is, from 0 (far from the pointer) to 1 (right under it). */
	function weigh(x: number, y: number) {
		const all = letters();
		const far = reach * parseFloat(getComputedStyle(line).fontSize);
		// Measure them all before changing any, so the browser only has to work out the page once.
		const weights = all.map((letter) => {
			const { left, width } = letter.getBoundingClientRect();
			const { top, height } = letter.parentElement!.getBoundingClientRect(); // The word, as that never sags.
			const away = Math.min(1, Math.hypot(x - left - width / 2, y - top - height / 2) / far);
			return (1 + Math.cos(away * Math.PI)) / 2; // A smooth curve, like a washing line.
		});
		all.forEach((letter, i) => letter.style.setProperty('--weight', weights[i].toFixed(3)));
		return weights;
	}
	const weighAt = (event: PointerEvent) => weigh(event.clientX, event.clientY);
	const lift = () => weigh(Infinity, 0);

	/** Something lands on the line. It dips the most where it lands, then wobbles until it's still. */
	function press(event: PointerEvent) {
		const weights = weighAt(event);
		if (prefersReducedMotion.current || !line.contains(event.target as Node)) return;
		letters().forEach((letter, i) => {
			const dips = [0, 0.25, -0.15, 0.08, -0.03, 0].map((dip) => `0 ${dip * weights[i]}em`);
			letter.animate({ translate: dips }, { duration: 900, easing: 'ease-in-out' });
		});
	}

	/** A weight rolls along the line, from the first letter to the last. */
	function roll() {
		if (prefersReducedMotion.current) return;
		letters().forEach((letter, i) => {
			letter.animate({ translate: ['0 0', '0 0.3em', '0 0'], fontWeight: [400, 700, 400] }, { duration: 700, delay: i * 45, easing: 'ease-in-out' });
		});
	}

	$effect(() => {
		const watcher = new IntersectionObserver(([{ isIntersecting }]) => {
			if (!isIntersecting) return;
			watcher.disconnect(); // Once is enough.
			roll();
		});
		watcher.observe(line);
		return () => watcher.disconnect();
	});
</script>

<!-- The whole page, so letters feel a pointer before it reaches them. A finger is only there while it's down. -->
<svelte:window
	onpointerdown={press}
	onpointermove={weighAt}
	onpointerup={(event) => event.pointerType === 'touch' && lift()}
	onpointercancel={lift}
/>
<svelte:body onpointerleave={lift} />

<!-- dir="auto" puts Hebrew the right way round: here for the words, and below for the letters. -->
<span bind:this={line} dir="auto" class="tfe-heavy">
	<span class="tfe-heavy-spoken">{text}</span>
	<span class="tfe-heavy-line" aria-hidden="true">
		{#each words as word, w (w)}
			{w ? ' ' : ''}<span class="tfe-heavy-word" dir="auto">{#each word as letter, i (i)}<span class="tfe-heavy-letter" data-letter={letter}>{letter}</span>{/each}</span>
		{/each}
	</span>
</span>

<style>
	/* Keeps the hidden words below with the ones you can see, even inside something that scrolls. */
	.tfe-heavy {
		position: relative;
	}

	.tfe-heavy-word {
		display: inline-block;
	}

	/* A link's underline doesn't reach pieces like these unless they ask for it. */
	.tfe-heavy,
	.tfe-heavy-line,
	.tfe-heavy-word,
	.tfe-heavy-letter {
		text-decoration: inherit;
	}

	.tfe-heavy-letter {
		--weight: 0;
		display: inline-grid;
		justify-items: center;
		padding-bottom: 0.35em; /* Room to sag, so one line never lands on the next. */
		font-weight: calc(400 + 300 * var(--weight));
		transition: font-weight 0.2s;
	}

	/* A bold copy that nobody sees. It keeps enough room for the heaviest letter, so its neighbours never have to move. */
	.tfe-heavy-letter::after {
		content: attr(data-letter);
		height: 0;
		overflow: hidden;
		visibility: hidden;
		font-weight: 700;
	}

	/* The real words, for screen readers. Nobody can select them, so copying doesn't get everything twice. */
	.tfe-heavy-spoken {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		user-select: none;
	}

	@media (prefers-reduced-motion: no-preference) {
		.tfe-heavy-letter {
			transform: translateY(calc(var(--weight) * 0.35em));
			/* That 1.8 makes it go a bit too far and come back, like a spring. */
			transition:
				transform 0.5s cubic-bezier(0.3, 1.8, 0.5, 1),
				font-weight 0.2s;
		}
	}
</style>
