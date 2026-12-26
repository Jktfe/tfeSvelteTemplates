<!--
  CinemaReel — a dark cinema for your photographs. As you scroll to each one, a
  spotlight swings in and finds it, and then the whole picture lights up.

  Scrolling back plays it backwards. It's all CSS, so there's nothing to load. In
  browsers without scroll animations, or with less motion, every picture is lit.

  No dependencies beyond Svelte 5.
  Start with:
    <CinemaReel stills={[{ src: '/beach.jpg', alt: 'A sandy beach', title: 'The beach' }]} />
-->
<script lang="ts" module>
	export interface CinemaReelStill {
		src: string;
		/** What it shows, for people who can't see it. */
		alt: string;
		/** The big words underneath. */
		title?: string;
		/** A smaller line under those. */
		text?: string;
	}
</script>

<script lang="ts">
	let { stills }: { stills: CinemaReelStill[] } = $props();
</script>

<div class="cinema-reel">
	{#each stills as { src, alt, title, text }, i (i)}
		<figure>
			<div class="cinema-reel-screen">
				<img {src} {alt} />
				<div class="cinema-reel-darkness"></div>
			</div>
			{#if title || text}
				<figcaption>
					{#if title}<strong>{title}</strong>{/if}
					{#if text}<span>{text}</span>{/if}
				</figcaption>
			{/if}
		</figure>
	{/each}
</div>

<style>
	.cinema-reel {
		display: grid;
		gap: clamp(5rem, 18vh, 10rem);
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		padding: clamp(2rem, 8vh, 5rem) clamp(1rem, 4vw, 3rem);
		background: var(--cinema-reel-background, #050506);
		color: var(--cinema-reel-ink, #f4efe6);
	}

	figure {
		width: 100%;
		max-width: 75rem;
		margin: 0 auto;
	}

	.cinema-reel-screen {
		position: relative;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		overflow: clip; /* The same, but scroll() below looks past it to the page. */
	}

	/* A wide screen, once there's room for one. */
	@media (min-width: 48rem) {
		.cinema-reel-screen {
			aspect-ratio: 16 / 9;
		}
	}

	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.cinema-reel-darkness {
		display: none;
	}

	figcaption {
		display: grid;
		gap: 0.35rem;
		margin-top: 1.25rem;
	}

	strong {
		font: 400 clamp(1.5rem, 4vw, 2.5rem) / 1.15 Georgia, 'Times New Roman', serif;
		letter-spacing: -0.01em;
		text-wrap: balance;
	}

	@supports (animation-timeline: view()) {
		@media screen and (prefers-reduced-motion: no-preference) {
			/* Each screen keeps track of how far it's got up the page: 0% is just arriving, and 100% is just gone. */
			.cinema-reel-screen {
				view-timeline: --screen block;
			}

			/* A huge dark sheet with a soft round hole in it. Moving the sheet moves the spotlight, and growing it opens the light up. */
			.cinema-reel-darkness {
				--side: 1;
				display: block;
				position: absolute;
				top: 50%;
				left: 50%;
				width: 210%;
				aspect-ratio: 1;
				margin: -105% 0 0 -105%;
				background: radial-gradient(circle closest-side, transparent 7.5%, rgb(0 0 0 / 0.55) 9%, rgb(0 0 0 / 0.96) 11%);
				pointer-events: none;
				/* At the very top and bottom of the page you can't scroll any further to light a picture, so the
				   lights are up. They're up on a page too short to scroll as well, as none of this runs there. */
				opacity: 0;
				animation:
					cinema-reel-spotlight linear both,
					cinema-reel-lights-down linear both,
					cinema-reel-lights-up linear forwards;
				animation-timeline: --screen, scroll(), scroll();
				animation-range:
					normal,
					0% 12rem,
					calc(100% - 12rem) 100%;
				will-change: transform;
			}

			/* The light comes from the other side every other time. */
			figure:nth-child(even) .cinema-reel-darkness {
				--side: -1;
			}

			img {
				animation: settle linear both;
				animation-timeline: --screen;
			}
		}
	}

	@keyframes cinema-reel-spotlight {
		0%,
		10% {
			transform: translate(calc(var(--side) * -19%), 3%);
		}
		26% {
			transform: translate(calc(var(--side) * 7%), -2%); /* Too far… */
		}
		34% {
			transform: none; /* …found it. */
		}
		46%,
		60% {
			transform: scale(8);
		}
		74% {
			transform: none;
		}
		90%,
		100% {
			transform: translate(calc(var(--side) * 19%), 3%);
		}
	}

	@keyframes cinema-reel-lights-down {
		to {
			opacity: 1;
		}
	}
	@keyframes cinema-reel-lights-up {
		to {
			opacity: 0;
		}
	}

	/* The picture draws back a little as it goes by, like a camera. */
	@keyframes settle {
		from {
			transform: scale(1.15);
		}
	}
</style>
