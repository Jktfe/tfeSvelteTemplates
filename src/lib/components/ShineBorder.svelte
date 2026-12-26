<!--
  ===========================================================
  ShineBorder
  ===========================================================
  WHAT — wraps anything in a thin frame with a light that travels round it.
  WHY  — to draw the eye to one thing: a featured price, a call to action.

  USAGE
    <ShineBorder>
      <p>Look at me!</p>
    </ShineBorder>

  PROPS
    | Prop         | Type   | Default         | What it changes                  |
    |--------------|--------|-----------------|----------------------------------|
    | color        | string | '#146ef5'       | Colour of the light              |
    | colorTo      | string | same as `color` | Colour the tail fades into       |
    | duration     | number | 3               | Seconds for one lap              |
    | borderWidth  | number | 2               | Frame thickness, in pixels       |
    | borderRadius | number | 8               | Corner roundness, in pixels      |

  ACCESSIBILITY — the light is decoration, so screen readers skip it. It stands
    still for anyone who has asked their device for less motion.
  PERFORMANCE — no JavaScript runs after it renders, but the browser repaints
    the frame as it moves. Use it on one or two things, not a list of fifty.
  DEPENDENCIES — none. Copy this one file.
  ===========================================================
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		color?: string;
		colorTo?: string;
		duration?: number;
		borderWidth?: number;
		borderRadius?: number;
		/** Holds the light where it is. */
		paused?: boolean;
		children?: Snippet;
	}

	let {
		color = '#146ef5',
		colorTo = color,
		duration = 3,
		borderWidth = 2,
		borderRadius = 8,
		paused = false,
		children
	}: Props = $props();
</script>

<div
	class={['shine-border', { paused }]}
	style:--color={color}
	style:--color-to={colorTo}
	style:--lap="{duration}s"
	style:--width="{borderWidth}px"
	style:--radius="{borderRadius}px"
>
	<span class="glow" aria-hidden="true"><span class="frame"></span></span>
	{@render children?.()}
</div>

<style>
	/* Browsers can only animate a variable smoothly if they know what kind of
	   value it holds. This line says: --shine-angle is an angle. */
	@property --shine-angle {
		syntax: '<angle>';
		inherits: false;
		initial-value: 0deg;
	}

	.shine-border {
		position: relative;
		padding: var(--width);
		border-radius: var(--radius);
	}

	/* The glow sits on a parent because .frame is about to have its middle cut
	   out, and that cut would slice off its own glow too. */
	.glow {
		position: absolute;
		inset: 0;
		pointer-events: none; /* clicks go straight through to your content */
		filter: drop-shadow(0 0 6px var(--color));
	}

	.frame {
		position: absolute;
		inset: 0;
		padding: var(--width);

		/* Two layers. On top, a sweep of colour round the centre, like a radar:
		   clear, then the tail, then the bright tip. Underneath, a faint ring, so
		   there is always a border to see. */
		background:
			conic-gradient(
				from var(--shine-angle),
				transparent 55%,
				var(--color-to) 75%,
				var(--color) 96%,
				white 99%,
				transparent
			),
			color-mix(in srgb, var(--color) 25%, transparent);

		/* Cut out the middle. One mask covers everything, the other covers only
		   the area inside the padding. "exclude" keeps where they differ, which is
		   the padding itself: a hollow frame, so any background shows through. */
		mask:
			linear-gradient(black, black) content-box,
			linear-gradient(black, black);
		mask-composite: exclude;

		animation: travel var(--lap) linear infinite;
	}

	.glow,
	.frame {
		border-radius: var(--radius);
	}

	.paused .frame {
		animation-play-state: paused;
	}

	@keyframes travel {
		to {
			--shine-angle: 360deg;
		}
	}

	/* Still a lit frame, just not a moving one. */
	@media (prefers-reduced-motion: reduce) {
		.frame {
			animation: none;
		}
	}
</style>
