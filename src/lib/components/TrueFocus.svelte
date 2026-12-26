<!--
  TrueFocus — a phrase that comes into focus one word at a time.
  When it scrolls into view, a frame moves from word to word while the others
  blur. Then it opens around the whole phrase, and everything is sharp.
  Point at a word to focus on that one.

  CSS anchor positioning moves the frame, so nothing is measured in JavaScript.
  Browsers without it blur the words in turn, without the frame.

  Screen readers get plain text. People who prefer less motion see the finished phrase.

  No dependencies beyond Svelte 5.
  Start with <TrueFocus text="Look a little closer" />.
-->
<script lang="ts" module>
	export interface TrueFocusProps {
		text: string;
		/** How long each word stays in focus, in milliseconds. */
		cycleDuration?: number;
		/** Colour of the frame. Any CSS colour. */
		color?: string;
		/** How blurred the other words are, as a CSS length. "0" leaves them sharp. */
		blur?: string;
		/** Keep going round, instead of stopping after one pass. */
		loop?: boolean;
	}
</script>

<script lang="ts">
	let { text, cycleDuration = 700, color = 'currentColor', blur = '0.12em', loop = false }: TrueFocusProps = $props();

	const words = $derived(text.split(/\s+/).filter(Boolean));

	let phrase: HTMLElement;
	let onScreen = $state(false);
	/** The word whose turn it is. -1 means the whole phrase. */
	let turn = $state(-1);
	/** The word someone is pointing at. -1 means none. */
	let pointed = $state(-1);

	const focused = $derived(pointed >= 0 ? pointed : turn);

	$effect(() => {
		const observer = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting), { threshold: 0.5 });
		observer.observe(phrase);
		return () => observer.disconnect();
	});

	// When the words change, the one being pointed at may be gone.
	$effect(() => {
		void words;
		pointed = -1;
	});

	// Each time the phrase comes into view, give every word a turn.
	$effect(() => {
		if (!onScreen || words.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let next = 0;
		turn = next;
		const timer = setInterval(() => {
			next++;
			if (next === words.length) next = loop ? 0 : -1;
			turn = next;
			if (next === -1) clearInterval(timer);
		}, cycleDuration);
		return () => {
			clearInterval(timer);
			turn = -1;
		};
	});
</script>

<!-- Pointing is only decoration, so there's nothing here for a keyboard to reach. -->
<span
	bind:this={phrase}
	class={['true-focus', { whole: focused < 0 }]}
	style:--color={color}
	style:--blur={blur}
	role="presentation"
	onpointerleave={() => (pointed = -1)}
>
	<span class="words">
		{#each words as word, i (i)}
			{i > 0 ? ' ' : ''}<span
				class={['word', { focused: i === focused }]}
				role="presentation"
				onpointerenter={() => (pointed = i)}>{word}</span
			>
		{/each}
	</span>
	<span class="frame"></span>
</span>

<style>
	.true-focus,
	.words,
	.word {
		display: inline-block;
		max-width: 100%;
	}

	.true-focus {
		position: relative;
		overflow-wrap: anywhere; /* Breaks a word only if it can't fit on a line of its own. */
	}

	.word {
		transition: filter 0.3s;
	}

	.true-focus:not(.whole) .word:not(.focused) {
		filter: blur(var(--blur));
	}

	.frame {
		display: none;
	}

	/* The frame follows whatever is called --in-focus: one word, or all of them. */
	@supports (anchor-scope: all) {
		.true-focus {
			anchor-scope: --in-focus;
		}

		.focused,
		.whole .words {
			anchor-name: --in-focus;
		}

		.frame {
			--gap: 0.2em;
			--corner: 0.35em;
			display: block;
			position: absolute;
			position-anchor: --in-focus;
			top: calc(anchor(top) - var(--gap) / 2);
			left: calc(anchor(left) - var(--gap));
			width: calc(anchor-size(width) + var(--gap) * 2);
			height: calc(anchor-size(height) + var(--gap));
			box-sizing: border-box;
			border: 0.08em solid var(--color);
			border-radius: 0.1em;
			pointer-events: none;
			/* Shows only the four corners: one corner-sized square, repeated at each end. */
			mask: conic-gradient(from 0deg at var(--corner) var(--corner), transparent 75%, black 0) 0 0 /
				calc(100% - var(--corner)) calc(100% - var(--corner));
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.frame {
			transition: 0.35s cubic-bezier(0.5, 0, 0.2, 1);
			transition-property: top, left, width, height;
		}
	}
</style>
