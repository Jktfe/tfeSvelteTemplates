<!--
  PortfolioPhotographer — the top of a photographer's page. Photos drift past in
  black and white, and turn to colour as they go through the lens.

  People can pull them along, or stop them with the button. It's dark in both
  themes, so that the photos stand out.

  It needs Marquee.svelte beside it, and nothing else beyond Svelte 5.
  Start with:
    <PortfolioPhotographer photos={[{ src: '/beach.jpg', alt: 'A sandy beach' }]}>
      <h1>Your name</h1>
    </PortfolioPhotographer>
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface PortfolioPhoto {
		src: string;
		/** What it shows, for people who can't see it. */
		alt: string;
		/** Crops it, such as '1 / 1' for a square or '4 / 5' for a tall one. Without this, you see the whole photo. */
		shape?: string;
	}

	export interface PortfolioPhotographerProps {
		photos: PortfolioPhoto[];
		/** The words underneath: a heading, and a line or two. */
		children?: Snippet;
		/** How many seconds it takes for all the photos to go past. */
		duration?: number;
		/** What screen readers call the row of photos. */
		label?: string;
	}
</script>

<script lang="ts">
	import Marquee from './Marquee.svelte';

	let { photos, children, duration = 60, label = 'Photos' }: PortfolioPhotographerProps = $props();
</script>

<div class="tfe-portfolio">
	<div class="tfe-portfolio-reel">
		<Marquee {label} {duration} draggable>
			{#each photos as { src, alt, shape }, i (i)}
				<img {src} {alt} style:aspect-ratio={shape} />
			{/each}
		</Marquee>
		<div class="tfe-portfolio-glass tfe-portfolio-grey"></div>
		<div class="tfe-portfolio-glass tfe-portfolio-dark"></div>
		<svg class="tfe-portfolio-lens" viewBox="0 0 100 100" aria-hidden="true">
			<circle class="tfe-portfolio-marks" cx="50" cy="50" r="47.5" />
			<circle cx="50" cy="50" r="45" />
			<path d="M50 3v6M50 91v6M3 50h6M91 50h6" />
		</svg>
	</div>
	{#if children}<div class="tfe-portfolio-words">{@render children()}</div>{/if}
</div>

<style>
	.tfe-portfolio {
		--tall: clamp(13rem, 34vw, 21rem); /* How tall the photos are. */
		--lens: calc(var(--tall) * 1.16);
		--marquee-control-bg: transparent;
		--marquee-control-fg: var(--portfolio-ink, #f4efe6);
		box-sizing: border-box;
		min-width: 0;
		overflow: hidden;
		padding-block: calc(var(--tall) * 0.16) 2.5rem;
		background: var(--portfolio-background, #12100e);
		color: var(--portfolio-ink, #f4efe6);
		text-align: center;
	}

	.tfe-portfolio-reel {
		position: relative;
		isolation: isolate;
		background: var(--portfolio-background, #12100e); /* The grey needs something behind it between the photos, too. */
	}

	img {
		display: block;
		width: auto;
		max-width: none;
		height: var(--tall);
		margin-bottom: calc(var(--tall) * 0.1); /* Room for the bottom of the lens. */
		object-fit: cover;
	}

	/* Two sheets of glass over the photos: one takes the colour out, and one makes them darker.
	   Both have a round hole in the middle, so the photos only look their best through the lens. */
	.tfe-portfolio-glass {
		position: absolute;
		inset: 0 0 auto;
		height: var(--tall);
		-webkit-mask: radial-gradient(circle, transparent calc(var(--lens) * 0.45), #000 calc(var(--lens) * 0.45 + 1px));
		mask: radial-gradient(circle, transparent calc(var(--lens) * 0.45), #000 calc(var(--lens) * 0.45 + 1px));
	}

	.tfe-portfolio-grey {
		background: grey;
		mix-blend-mode: saturation;
	}

	.tfe-portfolio-dark {
		background: rgb(0 0 0 / 0.5);
	}

	.tfe-portfolio-lens {
		position: absolute;
		top: calc(var(--tall) / 2);
		left: 50%;
		width: var(--lens);
		height: var(--lens);
		margin: calc(var(--lens) / -2);
		fill: none;
		stroke: currentColor;
		stroke-width: 0.4;
	}

	.tfe-portfolio-marks {
		transform-origin: center;
		stroke-width: 3;
		stroke-dasharray: 0.4 2.084; /* 120 little marks. */
	}

	/* The glass is only there to look through. Hands go straight to the photos. */
	.tfe-portfolio-glass,
	.tfe-portfolio-lens {
		pointer-events: none;
	}

	.tfe-portfolio-words {
		margin-top: calc(var(--tall) * 0.1);
		padding-inline: 1.25rem;
	}

	.tfe-portfolio-words :global(:is(h1, h2, h3)) {
		margin: 0 0 0.75rem;
		color: inherit;
		font: 400 clamp(2.4rem, 7vw, 5rem) / 1.05 Georgia, 'Times New Roman', serif;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}

	.tfe-portfolio-words :global(p) {
		margin: 0 0 0.5rem;
		color: inherit;
		opacity: 0.8;
	}

	@media (prefers-reduced-motion: no-preference) {
		.tfe-portfolio-marks {
			animation: tfe-portfolio-focus 90s linear infinite;
		}

		/* The button that stops the photos stops the lens too. */
		.tfe-portfolio:has(:global([data-paused='true'])) .tfe-portfolio-marks {
			animation-play-state: paused;
		}
	}

	@keyframes tfe-portfolio-focus {
		to {
			transform: rotate(1turn);
		}
	}
</style>
