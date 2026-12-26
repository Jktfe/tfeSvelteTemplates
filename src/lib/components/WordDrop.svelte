<!--
  WordDrop — a headline whose words drop into place, one after another.

  Put it inside your own heading, and it takes that heading's font, size and colour.

  CSS does all of it, so it works without JavaScript. With less motion, the words
  are simply there. Screen readers get them as ordinary text, and so does copying.

  No dependencies beyond Svelte 5.
  Start with <h1><WordDrop text="Mind the step" /></h1>.
-->
<script lang="ts" module>
	export interface WordDropProps {
		/** The words to drop. If they change, the new ones drop in too. */
		text: string;
		/** Drops them letter by letter. */
		letters?: boolean;
		/** How long to wait before the first one, in milliseconds. */
		delay?: number;
	}

	const SPACE = ' '; // Svelte leaves out an ordinary space at the end of a loop.

	/** Splits a word into letters, keeping each emoji whole. */
	function split(word: string) {
		if (!('Segmenter' in Intl)) return Array.from(word); // For older browsers.
		return Array.from(new Intl.Segmenter().segment(word), (part) => part.segment);
	}
</script>

<script lang="ts">
	let { text, letters = false, delay = 0 }: WordDropProps = $props();

	/** Each word, in one piece or in letters, with the place of its first piece in the queue. */
	const words = $derived.by(() => {
		let place = 0;
		return text.trim().split(/\s+/).map((word) => {
			const pieces = letters ? split(word) : [word];
			const first = place;
			place += pieces.length;
			return { pieces, first };
		});
	});
	const count = $derived(words.reduce((sum, { pieces }) => sum + pieces.length, 0));
</script>

<!-- dir="auto" puts Arabic and Hebrew the right way round: here for the words, and below for the letters. -->
<span class="word-drop" dir="auto" style:--delay="{delay}ms" style:--count={count}>
	<span class="plain">{text}</span>
	<!-- New words are drawn afresh, so they all drop together. -->
	{#key `${letters} ${text}`}
		<span class="falling" aria-hidden="true">
			{#each words as { pieces, first }, i (i)}
				<!-- Each word stays whole when the line wraps. -->
				<span class="word" dir="auto">
					{#each pieces as piece, j (j)}<span class="piece" style:--place={first + j}>{piece}</span>{/each}
				</span>{SPACE}
			{/each}
		</span>
	{/key}
</span>

<style>
	.word-drop {
		position: relative;
	}

	/* A link's underline doesn't reach pieces like these unless they ask for it. */
	.word-drop,
	.falling,
	.word,
	.piece {
		text-decoration: inherit;
	}

	/* For screen readers. It can't be selected, or people would copy the words twice. */
	.plain {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		user-select: none;
		-webkit-user-select: none;
	}

	.word,
	.piece {
		display: inline-block;
		max-width: 100%;
		overflow-wrap: anywhere; /* Only for a word that's wider than the whole line. */
	}

	@media (prefers-reduced-motion: no-preference) {
		/* However many pieces there are, the last one sets off within 0.9 seconds of the first. */
		.piece {
			--gap: min(0.11s, 0.9s / var(--count));
			animation: drop 0.7s calc(var(--delay) + var(--place) * var(--gap)) cubic-bezier(0.3, 1.5, 0.6, 1) backwards;
		}
	}

	/* They start above their places, each leaning its own way. */
	@keyframes drop {
		from {
			opacity: 0;
			translate: 0 -0.9em;
			rotate: var(--lean, -14deg);
		}
	}

	.word:nth-child(even) .piece,
	.piece:nth-child(even) {
		--lean: 10deg;
	}

	.word:nth-child(3n) .piece,
	.piece:nth-child(3n) {
		--lean: 18deg;
	}
</style>
