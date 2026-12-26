<!--
  WordCloud — show which words matter most by making them bigger.

  Start with:
    <WordCloud words={[{ text: 'coffee', weight: 9 }, { text: 'tea', weight: 4 }]} />

  weight is any number: how often a word came up, how many votes it got.
  The browser lays the words out like a paragraph, so they never overlap,
  and they shrink together to fit a phone.
-->
<script lang="ts" module>
	export interface WordCloudWord {
		text: string;
		/** Bigger numbers make bigger words. */
		weight: number;
		/** Makes the word a link. */
		href?: string;
	}

	export interface WordCloudProps {
		words: WordCloudWord[];
		/** Text size of the lightest word, in pixels. */
		minSize?: number;
		/** Text size of the heaviest word, in pixels. */
		maxSize?: number;
		/** Your own colours. Any CSS colours will do. */
		palette?: string[];
		/** Stand every third word on its side, like a poster. */
		turn?: boolean;
		/** Makes the words buttons, and tells you which one was pressed. */
		onWordClick?: (word: WordCloudWord) => void;
		/** What the cloud shows, for screen readers. */
		label?: string;
		class?: string;
	}

	// Mixing in currentColor, the page's own text colour, darkens these on a light page and lightens them on a dark one.
	const COLOURS = ['#6366f1', '#db2777', '#0d9488', '#c46a08', '#0284c7'].map(
		(colour) => `color-mix(in oklab, ${colour} 60%, currentColor)`
	);
</script>

<script lang="ts">
	let { words, minSize = 16, maxSize = 64, palette = COLOURS, turn = false, onWordClick,
		label = 'Word cloud', class: className = '' }: WordCloudProps = $props();

	const lightest = $derived(Math.min(...words.map((word) => word.weight)));
	const heaviest = $derived(Math.max(...words.map((word) => word.weight)));

	/** Square roots stop one very heavy word from making all the others tiny. */
	function sizeOf(word: WordCloudWord) {
		const share = Math.sqrt((word.weight - lightest) / (heaviest - lightest || 1));
		return minSize + share * (maxSize - minSize);
	}

	// Heaviest first, then put the rest before and after it in turn, so the big words end up in the middle.
	const cloud = $derived.by(() => {
		const placed: (WordCloudWord & { size: number; color: string; turned: boolean })[] = [];
		[...words].sort((a, b) => b.weight - a.weight).forEach((word, index) => {
			const item = {
				...word,
				size: sizeOf(word),
				color: palette[index % palette.length],
				turned: turn && index % 3 === 1
			};
			if (index % 2) placed.unshift(item);
			else placed.push(item);
		});
		return placed;
	});
</script>

<div class={['wordcloud', className]}>
	<ul role="list" aria-label={label}>
		{#each cloud as word, index (index)}
			<li class={{ turned: word.turned }} style:--size={word.size} style:color={word.color} style:--order={index}>
				{#if word.href}
					<a class="wordcloud__word" href={word.href}>{word.text}</a>
				{:else if onWordClick}
					<button class="wordcloud__word" type="button" onclick={() => onWordClick(word)}>{word.text}</button>
				{:else}
					<span class="wordcloud__word">{word.text}</span>
				{/if}
			</li>
		{/each}
	</ul>
</div>

<style>
	.wordcloud {
		container-type: inline-size;
		inline-size: 100%;
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.25rem clamp(0.5rem, 2.5cqi, 1.1rem);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		/* Full size from 600px wide, and smaller to match below that. Never too small to read. */
		font-size: max(0.75rem, min(var(--size) * 1px, var(--size) / 6 * 1cqi));
		font-weight: 700;
		line-height: 1.1;
		max-inline-size: 100%;
		overflow-wrap: anywhere;
		animation: arrive 0.6s calc(var(--order) * 30ms) backwards cubic-bezier(0.2, 1.4, 0.4, 1);
		transition: opacity 0.2s;
	}

	/* Sideways text takes up sideways space, so turned words don't overlap either. */
	.turned {
		writing-mode: vertical-rl;
	}

	.wordcloud__word {
		display: inline-block;
	}

	a,
	button {
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 0.1em;
		background: none;
		color: inherit;
		font: inherit;
		text-decoration: none;
		cursor: pointer;
		transition: scale 0.2s;
	}

	:is(a, button):is(:hover, :focus-visible) {
		scale: 1.08;
	}

	:is(a, button):focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}

	/* Point at one word and the others step back. */
	@media (hover: hover) {
		ul:has(:is(a, button):hover) li:not(:hover) { opacity: 0.35; }
	}

	/* scale, not opacity: words can be read and reached from the very start. */
	@keyframes arrive {
		from { scale: 0.4; }
	}

	@media (prefers-reduced-motion: reduce) {
		li { animation: none; }
		a, button { transition: none; }
	}
</style>
