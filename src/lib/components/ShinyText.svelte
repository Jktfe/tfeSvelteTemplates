<!--
  ShinyText — a streak of colour slides across your words, and a star twinkles
  where it leaves.

  The words keep their own font, size and colour. With less motion, the star
  stays and the streak doesn't.

  To change the colours, set --shine to a few colours, such as: gold, white, gold.

  No dependencies beyond Svelte 5.
  Start with <h1><ShinyText text="Freshly polished" /></h1>.
-->
<script lang="ts">
	export interface ShinyTextProps {
		text: string;
		/** How long it is from one streak to the next. */
		seconds?: number;
		/** Holds the streak where it is. */
		paused?: boolean;
	}

	let { text, seconds = 3, paused = false }: ShinyTextProps = $props();
</script>

<span class={['shiny', { paused }]} data-text={text} style:--seconds="{seconds}s">{text}<i></i></span>

<style>
	.shiny {
		position: relative;
		display: inline-block;
		max-width: 100%;
		overflow-wrap: anywhere;
	}

	/* The same words again, on top. They're see-through, apart from the streak. The '' stops screen readers saying them twice. */
	.shiny::after {
		content: attr(data-text);
		content: attr(data-text) / '';
		position: absolute;
		inset: -0.25em 0; /* Taller than the line, so the tails of letters like y and p shine too. */
		padding: 0.25em 0;
		background: linear-gradient(105deg, transparent 42%, var(--shine, #f59e0b, #ec4899, #3b82f6), transparent 58%) 100% 0 / 300% 100%;
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		pointer-events: none;
	}

	/* This comes straight after the last letter, wherever the words end. The star sits on its corner. */
	i {
		position: relative;
		font-style: normal;
	}
	i::before {
		content: '✦';
		content: '✦' / '';
		position: absolute;
		left: -0.35em;
		top: -0.25em;
		font-size: 0.5em;
		line-height: 1;
		color: var(--star, #f59e0b);
	}

	@media (prefers-reduced-motion: no-preference) {
		.shiny::after {
			animation: shine var(--seconds) ease-in-out infinite;
		}
		i::before {
			animation: twinkle var(--seconds) ease-in-out infinite;
		}
		.paused::after,
		.paused i::before {
			animation-play-state: paused;
		}
	}

	/* The background is three times as wide as the words, with the streak in the middle. Sliding it takes the streak across. */
	@keyframes shine {
		50%,
		100% {
			background-position: 0 0;
		}
	}

	@keyframes twinkle {
		0%,
		38%,
		75%,
		100% {
			transform: scale(0);
		}
		52% {
			transform: scale(1.3) rotate(90deg);
		}
	}

	@media (prefers-reduced-motion: reduce), (forced-colors: active) {
		.shiny::after {
			display: none;
		}
	}
</style>
