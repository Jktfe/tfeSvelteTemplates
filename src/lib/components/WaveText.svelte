<!--
  WaveText — words that sit on a wave. Point at them, and the wave moves.

  CSS does all of it, so it works without JavaScript. With less motion, or on a
  touch screen, the wave holds still.

  Screen readers and copying get the words as ordinary text.

  No dependencies beyond Svelte 5.
  Start with <WaveText text="Making waves" />.
-->
<script lang="ts" module>
	export interface WaveTextProps {
		/** The words on the wave. */
		text: string;
		/** How far letters move up and down, compared to their size. 0.2 is a fifth of a letter. */
		height?: number;
		/** How many letters fit on one wave. */
		length?: number;
		/** How long each wave takes to pass, in milliseconds. */
		duration?: number;
		/** Keeps the wave moving, instead of waiting for someone to point at it. */
		playing?: boolean;
	}

	const SPACE = ' '; // Svelte leaves out an ordinary space at the end of a loop.

	/** Splits words into letters, keeping each emoji whole. */
	function split(words: string) {
		if (!('Segmenter' in Intl)) return Array.from(words); // For older browsers.
		return Array.from(new Intl.Segmenter().segment(words), (part) => part.segment);
	}
</script>

<script lang="ts">
	let { text, height = 0.2, length = 12, duration = 2000, playing = false }: WaveTextProps = $props();

	/** Each word, with the place of its first letter, so the wave runs on from word to word. */
	const words = $derived.by(() => {
		let place = 0;
		return text.split(/\s+/).map((word) => {
			const letters = split(word);
			const first = place;
			place += letters.length + 1; // One more for the space.
			return { letters, first };
		});
	});
</script>

<!-- dir="auto" puts Hebrew the right way round: here for the words, and below for the letters. -->
<span class={['wave', { playing }]} dir="auto" style:--height="{height}em" style:--length={length} style:--duration="{duration}ms">
	<span class="words">{text}</span>
	<!-- When the words change, all the letters start again together. Otherwise new ones would be out of step. -->
	{#key text}
		<span class="letters" aria-hidden="true">
			{#each words as { letters, first }, i (i)}
				<!-- Each word stays in one piece when the line wraps. -->
				<span class="word" dir="auto">
					{#each letters as letter, j (j)}<span class="letter" style:--place={first + j}>{letter}</span>{/each}
				</span>{SPACE}
			{/each}
		</span>
	{/key}
</span>

<style>
	.wave {
		position: relative;
		display: inline-block;
	}

	/* A link's underline doesn't reach pieces like these unless they ask for it. */
	.wave,
	.letters,
	.word,
	.letter {
		text-decoration: inherit;
	}

	/* For screen readers. It can't be selected, or people would copy the words twice. */
	.words {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		user-select: none;
		-webkit-user-select: none;
	}

	.word {
		display: inline-block;
		padding-block: var(--height); /* Room for the wave, on every line. */
		white-space: nowrap;
	}

	/* Every letter makes the same move, each a little later than the one before.
	   The wave is always paused part-way through, which is what gives it its shape. */
	.letter {
		--later: calc(var(--duration) * (var(--place) / var(--length) - 100)); /* 100 waves ago, so they've all begun. */
		display: inline-block;
		animation:
			bob calc(var(--duration) / 2) var(--later) infinite alternate paused,
			tilt calc(var(--duration) / 2) calc(var(--later) - var(--duration) / 4) infinite alternate paused;
		animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1); /* The curve of a real wave. */
	}

	@keyframes bob {
		from {
			translate: 0 var(--height);
		}
		to {
			translate: 0 calc(var(--height) * -1);
		}
	}

	/* A letter leans most where the wave is steepest, half-way between top and bottom. */
	@keyframes tilt {
		from {
			rotate: -12deg;
		}
		to {
			rotate: 12deg;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.playing .letter {
			animation-play-state: running;
		}

		/* Also when it's inside a link or a button that someone has reached with Tab. */
		:global(a:focus-visible) .letter,
		:global(button:focus-visible) .letter {
			animation-play-state: running;
		}

		/* Only with a real pointer. On a touch screen, a tap would leave it running. */
		@media (hover: hover) {
			.wave:hover .letter {
				animation-play-state: running;
			}
		}
	}
</style>
