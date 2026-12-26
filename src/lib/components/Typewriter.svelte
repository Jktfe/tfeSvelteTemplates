<!--
  Typewriter — types a phrase, rubs it out, then types the next one.
  It starts when it scrolls into view, and stops on the last phrase.

  Space is kept for the longest phrase, so nothing on the page jumps about.

  Screen readers get all the phrases as plain text. People who prefer less motion
  see the last phrase, and so does everyone if JavaScript doesn't load.

  No dependencies beyond Svelte 5.
  Start with <Typewriter phrases={['Hello', 'Nice to meet you']} />.
-->
<script lang="ts" module>
	export interface TypewriterProps {
		/** What to type, in order. It stops on the last one, so make that the one that matters. */
		phrases: string[];
		/** Roughly how long each letter takes, in milliseconds. Rubbing out is twice as fast. */
		typeSpeed?: number;
		/** How long each phrase stays before it's rubbed out, in milliseconds. */
		pauseDuration?: number;
		/** Start again after the last phrase, instead of stopping. */
		loop?: boolean;
		/** Stop typing and show the last phrase. Set it back to false to start again. */
		paused?: boolean;
	}

	/** Splits text into letters, keeping emoji whole. Older browsers may split a few. */
	const split = (text: string) =>
		'Segmenter' in Intl ? Array.from(new Intl.Segmenter().segment(text), ({ segment }) => segment) : Array.from(text);
</script>

<script lang="ts">
	import { untrack } from 'svelte';

	let { phrases, typeSpeed = 80, pauseDuration = 1500, loop = false, paused = false }: TypewriterProps = $props();

	const lines = $derived(phrases.map(split));

	let typewriter: HTMLElement;
	/** Undefined until the script has started and looked. */
	let onScreen = $state<boolean>();
	/** Which phrase is being typed, and how many letters so far. Null means the last one, complete. */
	let typing = $state<{ line: number; letters: number } | null>(null);
	/** Whether people have seen the last phrase. If so, leave it there for them to read. */
	let read = $state(false);

	const current = $derived(typing?.line ?? lines.length - 1);

	/** How many letters of phrase `i` show: none if it isn't up yet, all of them once it's done. */
	function typedCount(i: number, letters: string[]) {
		return i !== current ? 0 : (typing?.letters ?? letters.length);
	}

	$effect(() => {
		// If this script was slow, the words have already appeared.
		let late = getComputedStyle(typewriter).opacity === '1';
		const observer = new IntersectionObserver(([entry]) => {
			if (late && entry.isIntersecting) read = true;
			late = false;
			onScreen = entry.isIntersecting;
		});
		observer.observe(typewriter);
		return () => observer.disconnect();
	});

	// New phrases haven't been read yet.
	$effect(() => {
		void lines;
		read = false;
	});

	$effect(() => {
		if (onScreen === undefined || !lines.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		if (paused || !onScreen) read = false; // Next time, start from the beginning.
		if (paused || (read && !loop)) return;
		if (!onScreen) {
			typing = { line: 0, letters: 0 }; // Empty, so the ending never shows before the typing.
			return () => (typing = null);
		}
		read = false;

		let timer: ReturnType<typeof setTimeout>;
		const wait = (time: number) => new Promise((done) => (timer = setTimeout(done, time)));

		async function type() {
			for (let line = 0; line < lines.length; line++) {
				const length = lines[line].length;
				for (let letters = 0; letters <= length; letters++) {
					typing = { line, letters };
					await wait(typeSpeed * (0.5 + Math.random())); // Nobody types perfectly evenly.
				}
				await wait(pauseDuration);

				const isLast = line === lines.length - 1;
				if (isLast && !loop) break;
				for (let letters = length; letters >= 0; letters--) {
					typing = { line, letters };
					await wait(typeSpeed / 2);
				}
				if (isLast) line = -1; // Back to the first.
			}
			read = true;
		}
		// untrack lets the speeds change halfway through without starting again.
		untrack(type);

		// Without its timer, type() waits for ever, so it stops where it is.
		return () => {
			clearTimeout(timer);
			typing = null;
		};
	});
</script>

<span bind:this={typewriter} class={['typewriter', { waiting: onScreen === undefined }]}>
	{#each lines as letters, i (i)}
		<span class="phrase"
			><span class={{ cursor: typing && i === current }}>{letters.slice(0, typedCount(i, letters)).join('')}</span><span class="untyped"
				>{letters.slice(typedCount(i, letters)).join('')}</span
			></span
		>
	{/each}
</span>

<style>
	/* All the phrases share one space, so it's always big enough for the longest. */
	.typewriter {
		position: relative; /* Keeps the cursor from escaping when this is in a box that scrolls. */
		display: inline-grid;
		max-width: 100%;
		overflow-wrap: anywhere; /* Breaks a word only if it can't fit on a line of its own. */
	}

	.phrase {
		grid-area: 1 / 1;
		min-width: 0;
	}

	/* See-through, not gone. It keeps its space, and screen readers can still read it. */
	.untyped {
		opacity: 0;
		-webkit-user-select: none; /* Copying takes only the words people can see. */
		user-select: none;
	}

	/* The cursor floats after the last letter. If it took up room, it could push a word onto a new line. */
	.cursor::after {
		content: '';
		position: absolute;
		height: 1.2em; /* For older browsers. */
		height: 1lh; /* As tall as a line. */
		border-inline-start: 0.08em solid;
		animation: blink 1s steps(1) infinite;
	}

	/* Keeps the last phrase from flashing up before the typing starts. If the script
	   hasn't started after two seconds, the words appear anyway. */
	@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
		.waiting {
			animation: hide 2s;
		}
	}

	@keyframes hide {
		from,
		to {
			opacity: 0;
		}
	}

	@keyframes blink {
		50% {
			border-color: transparent;
		}
	}
</style>
