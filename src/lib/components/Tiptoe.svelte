<!--
  Tiptoe — letters that stretch up on tiptoe to see your pointer. The
  nearer it is, the taller they get.

  When they come into view, a wave runs through them, and pressing a letter sends
  out another. It works in any font, and never moves the words around it. With less
  motion, they stand still, and only change colour if you've given them one.

  No dependencies beyond Svelte 5.
  Start with <h1><Tiptoe text="Who's there?" /></h1>
-->
<script lang="ts" module>
	export interface TiptoeProps {
		text: string;
		/** How near the pointer has to be before a letter notices, in pixels. */
		radius?: number;
		/** How tall the nearest letter gets. 2 is twice as tall. */
		stretch?: number;
		/** The colour the nearest letter turns. */
		color?: string;
	}
</script>

<script lang="ts">
	import { tick } from 'svelte';

	let { text, radius = 160, stretch = 1.8, color = 'currentColor' }: TiptoeProps = $props();

	/** Splits a word into letters, keeping each emoji whole. */
	function split(word: string) {
		if (!('Segmenter' in Intl)) return Array.from(word); // For older browsers.
		return Array.from(new Intl.Segmenter().segment(word), (part) => part.segment);
	}

	// Letters stay with their word, so a line only breaks between words.
	const words = $derived(text.split(/\s+/).filter(Boolean).map(split));
	// How many letters come before each word, so every letter gets its own running number.
	const lettersBefore = $derived(words.map((_, w) => words.slice(0, w).flat().length));

	let line: HTMLElement;
	let waving = $state(false);
	/** The letter the wave starts from. */
	let start = $state(0);

	/** Tells each letter how near the pointer is, from 0 (far away) to 1 (right on it). */
	function look(x: number, y: number) {
		const letters = [...line.querySelectorAll<HTMLElement>('.letter')];
		// Measure them all before changing any, so the browser only has to work out the page once.
		const nearness = letters.map((letter) => {
			const { left, width } = letter.getBoundingClientRect();
			const { top, height } = letter.parentElement!.getBoundingClientRect(); // The word, as that never stretches.
			return Math.max(0, 1 - Math.hypot(x - left - width / 2, y - top - height / 2) / radius);
		});
		letters.forEach((letter, i) => letter.style.setProperty('--near', `${nearness[i]}`));
	}
	const lookAt = (event: PointerEvent) => look(event.clientX, event.clientY);
	const lookAway = () => look(Infinity, 0);

	async function wave(from: number) {
		start = from;
		// Take the last wave away first, and measure something so the browser notices. Otherwise it wouldn't start again.
		waving = false;
		await tick();
		line?.getBoundingClientRect();
		waving = true;
	}

	function press(event: PointerEvent) {
		lookAt(event);
		const letter = [...line.querySelectorAll('.letter')].indexOf(event.target as Element);
		if (letter >= 0) wave(letter);
	}

	$effect(() => {
		const watcher = new IntersectionObserver(([{ isIntersecting }]) => isIntersecting && wave(0));
		watcher.observe(line);
		return () => watcher.disconnect();
	});
</script>

<!-- The whole page, so letters notice a pointer before it reaches them. A finger is only there while it's down. -->
<svelte:window
	onpointerdown={press}
	onpointermove={lookAt}
	onpointerup={(event) => event.pointerType === 'touch' && lookAway()}
	onpointercancel={lookAway}
/>
<svelte:body onpointerleave={lookAway} />

<!-- dir="auto" puts Hebrew the right way round: here for the words, and below for the letters. -->
<span bind:this={line} dir="auto" class={['line', { waving }]} style:--start={start} style:--stretch={stretch} style:--color={color}>
	<span class="spoken">{text}</span>
	<span class="words" aria-hidden="true">
		{#each words as letters, w (w)}
			{w ? ' ' : ''}<span class="word" dir="auto">{#each letters as letter, i (i)}<span class="letter" style:--i={lettersBefore[w] + i}>{letter}</span>{/each}</span>
		{/each}
	</span>
</span>

<style>
	/* Keeps the hidden words below with the ones you can see, even inside something that scrolls. */
	.line {
		position: relative;
	}

	.word,
	.letter {
		display: inline-block;
	}

	/* A link's underline doesn't reach pieces like these unless they ask for it. */
	.line,
	.words,
	.word,
	.letter {
		text-decoration: inherit;
	}

	.letter {
		--near: 0;
		color: color-mix(in srgb, var(--color) calc(var(--near) * 100%), currentColor);
		transition: color 0.2s;
	}

	/* The real words, for screen readers. Nobody can select them, so copying doesn't get everything twice. */
	.spoken {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		user-select: none;
	}

	@media (prefers-reduced-motion: no-preference) {
		.letter {
			transform: scaleY(calc(1 + (var(--stretch) - 1) * var(--near)));
			transform-origin: 50% calc(50% + 0.35em); /* About where letters stand, in most fonts. */
			transition:
				transform 0.2s ease-out,
				color 0.2s;
		}

		/* The further a letter is from the start, the later it looks up. That's what makes it a wave. */
		.waving .letter {
			--away: max(var(--i) - var(--start), var(--start) - var(--i));
			animation: look-up 0.6s calc(var(--away) * 0.05s) ease-in-out;
		}
	}

	@keyframes look-up {
		50% {
			transform: scaleY(var(--stretch));
			color: var(--color);
		}
	}
</style>
