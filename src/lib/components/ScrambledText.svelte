<!--
  ScrambledText — a secret message that works itself out, letter by letter, when
  someone scrolls to it. Press it to scramble it again.

  With less motion, or without JavaScript, the words are just there. Screen
  readers always get the real words.

  No dependencies beyond Svelte 5.
  Start with <ScrambledText text="The biscuits are behind the flour" />.
-->
<script lang="ts">
	export interface ScrambledTextProps {
		text: string;
		/** How long it takes to work out the whole message. */
		seconds?: number;
	}

	let { text, seconds = 3 }: ScrambledTextProps = $props();

	/** How many letters are right so far. */
	let solved = $state(Infinity);
	let timer: ReturnType<typeof setInterval>;

	/**
	 * Each word, with the letters that are right and the ones still mixed up. A word is
	 * only ever mixed up with its own letters, so it stays the same width.
	 */
	const words = $derived.by(() => {
		let left = solved;
		return text.split(' ').map((word) => {
			const letters = [...word];
			const right = Math.max(0, Math.floor(left));
			left -= letters.length;
			const mixed = letters.slice(right).sort(() => Math.random() - 0.5);
			return { right: letters.slice(0, right).join(''), mixed: mixed.join('') };
		});
	});

	function play() {
		clearInterval(timer);
		const start = performance.now();
		timer = setInterval(() => {
			const done = (performance.now() - start) / (seconds * 1000);
			solved = done < 1 ? done * text.length : Infinity;
			if (done >= 1) clearInterval(timer);
		}, 70);
	}

	/** Mix it up, and start once someone can see it. */
	function waitToBeSeen(button: HTMLElement) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		solved = 0;
		const watcher = new IntersectionObserver(([entry]) => {
			if (!entry.isIntersecting) return;
			watcher.disconnect();
			play();
		});
		watcher.observe(button);
		return () => {
			watcher.disconnect();
			clearInterval(timer);
		};
	}

	function press() {
		if (!matchMedia('(prefers-reduced-motion: reduce)').matches) play();
	}
</script>

<button type="button" aria-label={text} onclick={press} {@attach waitToBeSeen}>
	{#each words as word, i (i)}{i ? ' ' : ''}{word.right}<span>{word.mixed}</span>{/each}
</button>

<style>
	button {
		max-width: 100%;
		padding: 0;
		border: 0;
		border-radius: 0.15em;
		background: none;
		color: inherit;
		font: inherit;
		font-kerning: none; /* Kerning would make a word change width as its letters move. */
		letter-spacing: inherit;
		text-align: inherit;
		overflow-wrap: anywhere;
		cursor: pointer;
	}

	button:focus-visible {
		outline: 3px solid;
		outline-offset: 3px;
	}

	/* Letters that aren't right yet. */
	span {
		color: var(--scrambled, #0d9488);
	}
</style>
