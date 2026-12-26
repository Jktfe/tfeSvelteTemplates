<!--
  ============================================================
  ScrollShadows - Edge Shadows for Scroll Containers
  ============================================================

  🎯 WHAT IT DOES
  Automatically casts inner shadows at the edges of a scrollable 
  container indicating that more content is available. The shadows 
  fade in and out dynamically based on the scroll position.

  ✨ FEATURES
  • Pure CSS implementation (no JS scroll listeners required!)
  • Uses modern CSS scroll-timeline (with a robust fallback)
  • Adaptive: Shadows disappear when you reach the edge
  • Works for both vertical and horizontal scrolling

  📦 DEPENDENCIES
  None. Svelte 5 + Modern CSS.
  ============================================================
-->

<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		direction?: 'vertical' | 'horizontal';
		shadowColor?: string;
		shadowSize?: string;
		class?: string;
		children: Snippet;
	}

	let {
		direction = 'vertical',
		shadowColor = 'rgba(0,0,0,0.15)',
		shadowSize = '2rem',
		class: className = '',
		children
	}: Props = $props();
</script>

<div 
	class="scroll-shadows-container dir-{direction} {className}"
	style:--shadow-color={shadowColor}
	style:--shadow-size={shadowSize}
>
	<div class="scroll-content">
		{@render children()}
	</div>
</div>

<style>
	/* 
	  The container that holds the masks/shadows. 
	  It must be relative so absolute pseudo-elements attach to it. 
	*/
	.scroll-shadows-container {
		position: relative;
		display: flex;
		/* Stay within the height or max-height of whatever holds this. */
		box-sizing: border-box;
		max-height: 100%;
		/* Let the shadows, drawn out here, follow the scrolling that happens inside. */
		timeline-scope: --scroll-timeline;
		overflow: hidden;
		border-radius: inherit; /* Inherit rounded corners from parent */
	}

	.scroll-content {
		flex: 1;
		/* Enable scrolling on the inner wrapper */
		overflow: auto;
		/* Setup the scroll timeline for the animation */
		scroll-timeline: --scroll-timeline var(--scroll-axis);
	}

	/* Directional axes */
	.dir-vertical .scroll-content {
		overflow-y: auto;
		overflow-x: hidden;
		--scroll-axis: y;
	}

	.dir-horizontal .scroll-content {
		overflow-x: auto;
		overflow-y: hidden;
		--scroll-axis: x;
		display: flex; /* Often needed for horizontal content */
	}

	/* 
	  The Shadows (Start & End)
	  We use pseudo-elements on the container that sit ABOVE the scroll content.
	*/
	.scroll-shadows-container::before,
	.scroll-shadows-container::after {
		content: '';
		position: absolute;
		z-index: 10;
		pointer-events: none;
		/* Hidden when everything fits. Scrolling content turns the animation on. */
		opacity: 0;
		/* Animate based on the scroll position of the content */
		animation-timeline: --scroll-timeline;
		animation-fill-mode: both;
		animation-timing-function: linear;
	}

	/* ========================================================
	   VERTICAL SHADOWS 
	   ======================================================== */
	.dir-vertical::before,
	.dir-vertical::after {
		left: 0; right: 0;
		height: var(--shadow-size);
	}

	/* Top shadow: fades OUT as you scroll down */
	.dir-vertical::before {
		top: 0;
		background: linear-gradient(to bottom, var(--shadow-color), transparent);
		animation-name: shadow-fade-out;
	}

	/* Bottom shadow: fades IN as you scroll down (initially visible unless content is short) */
	.dir-vertical::after {
		bottom: 0;
		background: linear-gradient(to top, var(--shadow-color), transparent);
		animation-name: shadow-fade-in;
	}

	/* ========================================================
	   HORIZONTAL SHADOWS 
	   ======================================================== */
	.dir-horizontal::before,
	.dir-horizontal::after {
		top: 0; bottom: 0;
		width: var(--shadow-size);
	}

	/* Left shadow: fades OUT as you scroll right */
	.dir-horizontal::before {
		left: 0;
		background: linear-gradient(to right, var(--shadow-color), transparent);
		animation-name: shadow-fade-out;
	}

	/* Right shadow: fades IN as you scroll right */
	.dir-horizontal::after {
		right: 0;
		background: linear-gradient(to left, var(--shadow-color), transparent);
		animation-name: shadow-fade-in;
	}

	/* ========================================================
	   SCROLL TIMELINE ANIMATIONS
	   These are driven by scroll progress (0% to 100%)
	   ======================================================== */
	
	@keyframes shadow-fade-out {
		0% { opacity: 0; }      /* At the very start, no top/left shadow */
		5% { opacity: 1; }      /* As soon as you scroll a bit, show it */
		100% { opacity: 1; }
	}

	@keyframes shadow-fade-in {
		0% { opacity: 1; }      /* At the start, show bottom/right shadow (implies more content) */
		95% { opacity: 1; }     
		100% { opacity: 0; }    /* At the very end, hide it */
	}

	/* ========================================================
	   FALLBACK (No scroll-timeline support)
	   Uses the classic Lea Verou 'background-attachment: local' trick.
	   ======================================================== */
	@supports not (animation-timeline: scroll()) {
		.scroll-shadows-container::before,
		.scroll-shadows-container::after {
			display: none; /* Hide modern pseudo-elements */
		}

		.dir-vertical .scroll-content {
			background: 
				/* Shadow covers */
				linear-gradient(white 30%, rgba(255,255,255,0)),
				linear-gradient(rgba(255,255,255,0), white 70%) 0 100%,
				/* Shadows */
				radial-gradient(farthest-side at 50% 0, var(--shadow-color), transparent),
				radial-gradient(farthest-side at 50% 100%, var(--shadow-color), transparent) 0 100%;
			background-repeat: no-repeat;
			background-color: white;
			background-size: 100% 40px, 100% 40px, 100% 14px, 100% 14px;
			background-attachment: local, local, scroll, scroll;
		}

		.dir-horizontal .scroll-content {
			background: 
				linear-gradient(to right, white 30%, rgba(255,255,255,0)),
				linear-gradient(to left, rgba(255,255,255,0), white 70%) 100% 0,
				radial-gradient(farthest-side at 0 50%, var(--shadow-color), transparent),
				radial-gradient(farthest-side at 100% 50%, var(--shadow-color), transparent) 100% 0;
			background-repeat: no-repeat;
			background-color: white;
			background-size: 40px 100%, 40px 100%, 14px 100%, 14px 100%;
			background-attachment: local, local, scroll, scroll;
		}
	}
</style>
