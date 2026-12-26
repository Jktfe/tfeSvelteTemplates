<!--
  ExpandingCard — a card that unfolds, like a leaflet, to tell you more.
  Click it, or press Enter or Space, and a second page swings open.
  It opens to the side when there's room, and downwards when there isn't.

  The browser does the hard parts:
  - <details> opens, closes, and tells screen readers which it is
  - a container query picks the direction, from the space the card has
  Older browsers open the card downwards, without the animation.

  No dependencies beyond Svelte 5.
  Start with <ExpandingCard imageSrc="/hill.webp" heading="The hill" compactText="Worth the climb" expandedText="…" />.
-->
<script lang="ts" module>
	export interface ExpandingCardProps {
		/** The picture on the front. */
		imageSrc: string;
		/** What the picture shows. Leave it out if the picture is only decoration. */
		imageAlt?: string;
		heading: string;
		/** A few words for the front of the card. */
		compactText: string;
		/** The rest of the story, on the page that unfolds. */
		expandedText: string;
		/** Any CSS colour. */
		bgColor?: string;
		/** Whether the card is open. Use bind:open to follow or change it. */
		open?: boolean;
	}
</script>

<script lang="ts">
	let {
		imageSrc,
		imageAlt = '',
		heading,
		compactText,
		expandedText,
		bgColor = '#ecfccb',
		open = $bindable(false)
	}: ExpandingCardProps = $props();

	// Older saved cards hold a Tailwind class name instead of a colour.
	const LEGACY_CLASS_COLORS: Record<string, string> = {
		'bg-lime-100': '#ecfccb',
		'bg-green-100': '#dcfce7',
		'bg-orange-100': '#ffedd5',
		'bg-cyan-100': '#cffafe',
		'bg-purple-100': '#f3e8ff',
		'bg-sky-100': '#e0f2fe',
		'bg-pink-100': '#fce7f3',
		'bg-red-100': '#fee2e2',
		'bg-yellow-100': '#fef9c3',
		'bg-stone-100': '#f5f5f4',
		'bg-amber-100': '#fef3c7',
		'bg-blue-100': '#dbeafe',
		'bg-blue-200': '#bfdbfe'
	};

</script>

<div class="space">
	<details class="tfe-expanding-card" bind:open style:--card={LEGACY_CLASS_COLORS[bgColor] ?? bgColor}>
		<summary>
			<img src={imageSrc} alt={imageAlt} />
			<h3>{heading}</h3>
			<p>{compactText}</p>
		</summary>
		<p class="more">{expandedText}</p>
	</details>
</div>

<style>
	/* The card measures this box, not the window, to choose which way to open. */
	.space {
		container-type: inline-size;
		width: 100%;
		min-width: 0; /* So cards can share a row. */
		/* Its width if a parent, such as a flex row, asks how wide the card would like to be. */
		contain-intrinsic-inline-size: 18.2rem;
	}

	.tfe-expanding-card {
		color-scheme: light dark;
		box-sizing: border-box;
		width: fit-content;
		max-width: 100%;
		margin-inline: auto;
		border: 1px solid light-dark(#0002, #fff3);
		border-radius: 1.5rem;
		overflow: clip;
		background: light-dark(var(--card), color-mix(in srgb, var(--card) 18%, #111827));
		color: light-dark(#111827, #f9fafb);
		box-shadow: 0 1rem 2rem -1rem light-dark(#0f172a66, #000);
		line-height: 1.5;
		/* Lets the browser animate to "auto", the text's own height. */
		interpolate-size: allow-keywords;
	}

	:global([data-theme='light']) .tfe-expanding-card { color-scheme: light; }
	:global([data-theme='dark']) .tfe-expanding-card { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .tfe-expanding-card { color-scheme: light; }

	/* The front of the card. All of it is the button. */
	summary {
		position: relative;
		box-sizing: border-box;
		display: block;
		width: 18rem;
		max-width: 100%;
		padding: 1rem;
		border-radius: 1.5rem;
		cursor: pointer;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary:focus-visible {
		outline: 3px solid light-dark(#1d4ed8, #93c5fd);
		outline-offset: -4px;
	}

	img {
		display: block;
		width: 100%;
		height: 12rem;
		border-radius: 0.75rem;
		object-fit: cover;
	}

	h3,
	p {
		margin: 0;
		overflow-wrap: break-word;
	}

	h3 {
		/* Leaves room for the plus sign. */
		padding: 0.9rem 2rem 0.2rem 0;
		font-size: 1.25rem;
		font-weight: 700;
		line-height: 1.2;
		color: inherit;
	}

	/* A plus sign, which turns into a cross when the card is open. */
	summary::after {
		content: '';
		position: absolute;
		top: 14.1rem;
		right: 1.1rem;
		width: 1rem;
		aspect-ratio: 1;
		background:
			linear-gradient(currentColor 0 0) center / 100% 2px no-repeat,
			linear-gradient(currentColor 0 0) center / 2px 100% no-repeat;
		transition: rotate 400ms;
	}

	.tfe-expanding-card[open] summary::after {
		rotate: 135deg;
	}

	/* The page that unfolds. */
	.more {
		box-sizing: border-box;
		width: 18rem;
		max-width: 100%;
		padding: 0.25rem 1rem 1.25rem;
		transform-origin: top;
		transform: perspective(60rem) rotateX(-80deg);
		transition: transform 400ms;
	}

	.tfe-expanding-card[open] .more {
		transform: none;
	}

	/* The browser's own box around everything after the summary. */
	.tfe-expanding-card::details-content {
		height: 0;
		overflow: clip;
		transition: 400ms allow-discrete;
		transition-property: height, width, content-visibility;
	}

	.tfe-expanding-card[open]::details-content {
		height: auto;
	}

	/* Room for both pages side by side. */
	@supports selector(::details-content) {
		@container (min-width: 38rem) {
			.tfe-expanding-card {
				display: flex;
			}

			summary {
				flex: none;
				align-self: flex-start; /* Stays its own height beside a long second page. */
			}

			.tfe-expanding-card::details-content {
				width: 0;
				height: auto;
			}

			.tfe-expanding-card[open]::details-content {
				width: 20rem;
			}

			.more {
				/* Full width from the start, so the words don't rewrap as the page opens. */
				width: 20rem;
				max-width: none;
				padding: 1.25rem 1.5rem 1.25rem 0.75rem;
				transform-origin: left;
				transform: perspective(60rem) rotateY(80deg);
			}
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tfe-expanding-card::details-content,
		.more,
		summary::after {
			transition: none;
		}
	}
</style>
