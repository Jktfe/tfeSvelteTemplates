<!--
  AnimatedText — a phrase on a curve, with another one hiding behind it. Point at
  it, tap it, or press Enter on it, and they swap.

  With less motion, they swap at once. Without JavaScript, pointing still works.

  To send lots of things moving along a line, use PathMarquee.

  No dependencies beyond Svelte 5.
  Start with <AnimatedText text="What the cat did" swapText="It was the dog" />.
-->
<script lang="ts" module>
	export interface AnimatedTextProps {
		/** The phrase people see first. */
		text: string;
		/** The one that takes its place. */
		swapText: string;
		/** The curve to sit on: the d="…" of an SVG path. */
		path?: string;
		/** The size of the drawing the curve came from: left, top, width, height. */
		viewBox?: string;
	}
</script>

<script lang="ts">
	let { text, swapText, path = 'M10 95C120 5 210 5 300 75S480 145 590 55', viewBox = '0 0 600 150' }: AnimatedTextProps = $props();

	const id = $props.id();

	/** Pressing keeps the second phrase showing, until the next press. */
	let swapped = $state(false);

	/** How much room a phrase needs, counted in letters. Chinese, Japanese and Korean ones are about twice as wide. */
	const room = (phrase: string) => phrase.replace(/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/g, '$&$&').length;

	/** Small enough for the longer phrase to fit, even in bold capitals. Letters past the end of a curve aren't drawn. */
	const size = $derived.by(() => {
		const width = Number(viewBox.trim().split(/[\s,]+/)[2]);
		return Math.min(width / 12, width / (Math.max(room(text), room(swapText)) * 0.72));
	});
</script>

<button type="button" class={{ swapped }} aria-pressed={swapped} aria-label="{text} — {swapText}" onclick={() => (swapped = !swapped)}>
	<svg {viewBox} style:font-size="{size}px" aria-hidden="true">
		<path {id} d={path} />
		<text class="first"><textPath href="#{id}" startOffset="50%">{text}</textPath></text>
		<text class="second"><textPath href="#{id}" startOffset="50%">{swapText}</textPath></text>
	</svg>
</button>

<style>
	button {
		--second: 0; /* 0 shows the first phrase, and 1 shows the second. */
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	.swapped {
		--second: 1;
	}

	/* Only where there's a real pointer. On a touch screen, :hover would stick after a tap. */
	@media (hover: hover) {
		button:hover {
			--second: 1;
		}
	}

	button:focus-visible {
		outline: 3px solid;
		outline-offset: 3px;
	}

	svg {
		display: block;
		width: 100%;
		overflow: visible;
	}

	path {
		fill: none;
	}

	text {
		fill: currentColor;
		text-anchor: middle; /* With startOffset="50%", this centres the words on the curve. */
	}

	/* One phrase spreads out as it fades, while the other one closes up. */
	.first {
		opacity: calc(1 - var(--second));
		letter-spacing: calc(var(--second) * 0.3em);
	}

	.second {
		opacity: var(--second);
		letter-spacing: calc((1 - var(--second)) * 0.3em);
	}

	@media (prefers-reduced-motion: no-preference) {
		text {
			transition:
				opacity 0.4s,
				letter-spacing 0.6s cubic-bezier(0.2, 0.8, 0.3, 1);
		}
	}
</style>
