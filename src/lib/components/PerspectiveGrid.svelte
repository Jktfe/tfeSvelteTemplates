<!--
  ============================================================
  PerspectiveGrid
  ============================================================

  WHAT — a floor of lines running off to the horizon, rolling towards
  you behind whatever you put on it.

  WHY — for a headline with somewhere behind it, and nothing to press.

  FEATURES
  • Two gradients and a tilt: no canvas and no animation script
  • Lines fade out before the horizon, so they don't shimmer there
  • Light and dark colours, or your own
  • Browsers that can, stop drawing it while it's off screen

  ACCESSIBILITY
  • The floor is decoration, hidden from screen readers
  • With reduced motion it stands still
  • It moves for ever, so give people a way to set `paused`

  DEPENDENCIES — none.

  USAGE
  <PerspectiveGrid>
    <h2>Somewhere behind it</h2>
  </PerspectiveGrid>

  PROPS
  | Prop     | Type    | Default | Description |
  |----------|---------|---------|-------------|
  | children | Snippet | needed  | What sits on top |
  | paused   | boolean | false   | Holds the floor still |

  CSS variables, set on anything around it: --tfe-floor-line (colour),
  --tfe-floor-size (64px squares), --tfe-floor-duration (1.6s a square),
  --tfe-floor-horizon (50% of the way down).
  ============================================================
-->

<script lang="ts">
	import type { Snippet } from 'svelte';

	export interface PerspectiveGridProps {
		children: Snippet;
		paused?: boolean;
	}

	let { children, paused = false }: PerspectiveGridProps = $props();
</script>

<div class="tfe-floor">
	<div class="tfe-floor-view" aria-hidden="true">
		<div class={['tfe-floor-tiles', { 'tfe-floor-still': paused }]}></div>
	</div>
	<div class="tfe-floor-words">{@render children()}</div>
</div>

<style>
	/* Light or dark: data-theme if the page sets one, otherwise the system. */
	.tfe-floor {
		position: relative;
		isolation: isolate; /* Keeps the floor behind the words and in front of your background. */
		color-scheme: light dark;
	}
	:global([data-theme='light']) .tfe-floor { color-scheme: light; }
	:global([data-theme='dark']) .tfe-floor { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .tfe-floor { color-scheme: light; }

	/* The window we see the floor through. Its top edge is the horizon. */
	.tfe-floor-view {
		position: absolute;
		inset: var(--tfe-floor-horizon, 50%) 0 0;
		z-index: -1;
		overflow: hidden;
		pointer-events: none;
		content-visibility: auto; /* Not drawn while it's off screen. */
		perspective: 300px;
		/* The horizon of a floor tilted 75° is 80px above this point: 300px ÷ tan 75°. */
		perspective-origin: 50% 80px;
		mask-image: linear-gradient(transparent 35%, #000 80%); /* Gone before the lines break into dots. */
	}

	/* Much wider and longer than the window, so the far end still fills it. */
	.tfe-floor-tiles {
		--square: var(--tfe-floor-size, 64px);
		--line: var(--tfe-floor-line, light-dark(#6d4fd6, #6fdcf5));
		position: absolute;
		bottom: 0;
		left: -200%;
		width: 500%;
		height: 1200px;
		background-image:
			linear-gradient(90deg, var(--line) 2px, transparent 2px),
			linear-gradient(var(--line) 3px, transparent 3px); /* Thicker, as the tilt squashes these. */
		background-position: 50% 0;
		background-size: var(--square) var(--square);
		transform: rotateX(75deg);
		transform-origin: 50% 100%;
		animation: tfe-floor-roll var(--tfe-floor-duration, 1.6s) linear infinite;
	}

	/* Exactly one square, so the end looks just like the start. */
	@keyframes tfe-floor-roll {
		from {
			transform: rotateX(75deg) translateY(0);
		}
		to {
			transform: rotateX(75deg) translateY(var(--square));
		}
	}

	.tfe-floor-still {
		animation-play-state: paused;
	}

	@media (prefers-reduced-motion: reduce) {
		.tfe-floor-tiles {
			animation: none;
		}
	}
</style>
