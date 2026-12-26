<!--
  ============================================================
  DOT MATRIX REVEAL
  ============================================================

  WHAT — a picture with a second one hiding behind it, which comes
  through as a spreading circle of growing dots.

  WHY — for a before and after, a question and its answer, or a
  picture with a punchline. A mouse gets a preview by pointing;
  a tap, a click or Enter keeps the second picture up.

  FEATURES
  • CSS draws the dots, with a mask: no canvas and no animation loop
  • The circle starts where you point or press
  • A real button, with each picture's own description
  • Older browsers simply swap the pictures

  ACCESSIBILITY
  • Tab to it, then Enter or Space. A held Enter counts once.
  • The button is named after whichever picture is on show
  • With reduced motion the second picture simply appears

  DEPENDENCIES — none.

  USAGE
  <DotMatrixReveal
    src="/cake.svg"
    alt="The last slice of cake"
    revealSrc="/dog.svg"
    revealAlt="An empty plate and a guilty dog"
  />

  PROPS
  | Prop      | Type   | Default  | Description |
  |-----------|--------|----------|-------------|
  | src       | string | required | The picture on show |
  | alt       | string | required | What it shows |
  | revealSrc | string | required | The picture behind it, best in the same shape |
  | revealAlt | string | required | What that one shows |

  Set --dot-matrix-size (14px) and --dot-matrix-duration (600ms) anywhere around it.
  ============================================================
-->

<script lang="ts">
	export interface DotMatrixRevealProps {
		src: string;
		alt: string;
		revealSrc: string;
		revealAlt: string;
	}

	let { src, alt, revealSrc, revealAlt }: DotMatrixRevealProps = $props();

	let kept = $state(false); // Pressed, so it stays.
	let peeking = $state(false); // A mouse is over it.
	const shown = $derived(kept || peeking);
	let start = $state({ x: '50%', y: '50%' });

	// Only while it's hidden: moving a circle that's part way across would make it jump.
	function startFrom(event: MouseEvent & { currentTarget: HTMLElement }) {
		if (shown) return;
		const box = event.currentTarget.getBoundingClientRect();
		start = { x: `${event.clientX - box.left}px`, y: `${event.clientY - box.top}px` };
	}
</script>

<button
	type="button"
	class={['dot-matrix', { shown }]}
	style:--dmr-x={start.x}
	style:--dmr-y={start.y}
	onpointerenter={(event) => {
		if (event.pointerType !== 'mouse') return;
		startFrom(event);
		peeking = true;
	}}
	onpointerleave={() => (peeking = false)}
	onclick={(event) => {
		// A press from the keyboard has nowhere in particular, so start in the middle.
		if (event.detail) startFrom(event);
		else if (!shown) start = { x: '50%', y: '50%' };
		kept = !kept;
		// Or the mouse, still sitting there, would keep it up and the button would seem broken.
		if (!kept) peeking = false;
	}}
	onkeydown={(event) => {
		if (event.key === 'Enter' && event.repeat) event.preventDefault();
	}}
>
	<!-- Only the picture on show has a description, so the button is never named after both. -->
	<img {src} alt={shown ? '' : alt} draggable="false" />
	<img class="second" src={revealSrc} alt={shown ? revealAlt : ''} draggable="false" />
</button>

<style>
	/* 0 is all hidden and 1 is all showing. Naming it as a number lets CSS animate it. */
	@property --tfe-dmr-spread {
		syntax: '<number>';
		inherits: false;
		initial-value: 0;
	}

	.dot-matrix {
		position: relative;
		display: block;
		width: 100%;
		height: fit-content; /* Or a tall neighbour in a row would stretch it. */
		padding: 0;
		overflow: hidden;
		border: 0;
		border-radius: inherit;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	.dot-matrix:focus-visible {
		outline: 3px solid currentColor;
		outline-offset: 3px;
	}

	img {
		display: block;
		width: 100%;
	}

	.second {
		position: absolute;
		inset: 0;
		height: calc(100% + 1px); /* WebKit can blur the mask's last row, so hide that below the edge. */
		object-fit: cover;
		opacity: 0;
		/* Written out too, or a browser without @property drops the whole mask and shows the picture. */
		--tfe-dmr-spread: 0;
	}

	.shown .second {
		opacity: 1;
		--tfe-dmr-spread: 1;
	}

	/* The dots. A browser without masks, or somebody who wants less movement, gets the plain swap above. */
	@media (prefers-reduced-motion: no-preference) {
		@supports (mask-composite: intersect) {
			.second {
				--dmr-dot: calc(var(--dot-matrix-size, 14px) * var(--tfe-dmr-spread) * 0.75);
				--dmr-edge: calc(var(--tfe-dmr-spread) * 150%);
				opacity: 1;
				/* A grid of dots that swell, kept inside a circle that spreads. */
				mask-image:
					radial-gradient(circle, #000 var(--dmr-dot), transparent calc(var(--dmr-dot) + 1px)),
					radial-gradient(circle farthest-corner at var(--dmr-x) var(--dmr-y), #000 calc(var(--dmr-edge) - 40%), transparent var(--dmr-edge));
				mask-size:
					var(--dot-matrix-size, 14px) var(--dot-matrix-size, 14px),
					100% 100%;
				mask-composite: intersect;
				transition: --tfe-dmr-spread var(--dot-matrix-duration, 600ms) ease-in-out;
			}
		}
	}
</style>
