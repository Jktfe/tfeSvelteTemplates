<!--
  GestureGate — frosted glass over something, that clears when you draw a shape.
  Draw a circle, and the frost melts away from where you drew it.

  Not everyone can draw, so there's always a button as well. It asks for a
  second press, so a stray one can't open the gate.

  This is a bit of fun, not security. What's behind the frost is already in the
  page, and anyone can find it. Never use it to protect something private.

  Without JavaScript there's no frost. If the script fails to load, the frost
  clears by itself after ten seconds.

  No dependencies beyond Svelte 5.
  Start with <GestureGate>A surprise</GestureGate>.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface GestureGateProps {
		/** What's behind the frost. */
		children: Snippet;
		shape?: 'circle' | 'tick';
		/** Whether the frost has cleared. Use bind:open to follow it, or to close it again. */
		open?: boolean;
		/** The words above the pad. Left out, they match the shape. */
		label?: string;
		/** Shown when the drawing isn't close enough. */
		againLabel?: string;
		/** The button for people who can't draw, or would rather not. */
		buttonLabel?: string;
		/** Shown after the button's first press. */
		confirmLabel?: string;
		/** Colour of the line you draw. Any CSS colour. */
		color?: string;
	}

	/** A place on the drawing pad, which is 100 wide and 100 tall. */
	export interface Point {
		x: number;
		y: number;
	}

	const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

	/** The smallest box that fits round the drawing. */
	function boxAround(points: Point[]) {
		const xs = points.map((point) => point.x);
		const ys = points.map((point) => point.y);
		const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
		return { size: Math.max(right - left, bottom - top), middle: { x: (left + right) / 2, y: (top + bottom) / 2 } };
	}

	/** Goes most of the way round, and stays roughly the same distance from the middle. */
	export function isCircle(points: Point[]) {
		const { size, middle } = boxAround(points);
		const distances = points.map((point) => distance(point, middle));

		let turned = 0;
		for (let i = 1; i < points.length; i++) {
			const before = Math.atan2(points[i - 1].y - middle.y, points[i - 1].x - middle.x);
			const after = Math.atan2(points[i].y - middle.y, points[i].x - middle.x);
			// Going back the other way takes away again, so a scribble adds up to nothing.
			turned += Math.atan2(Math.sin(after - before), Math.cos(after - before));
		}
		const degrees = Math.abs(turned * 180) / Math.PI;

		return size > 30 && degrees > 300 && Math.min(...distances) > Math.max(...distances) * 0.4;
	}

	/** Goes down to the right, then back up to the right, without wandering. */
	export function isTick(points: Point[]) {
		const first = points[0];
		const last = points[points.length - 1];
		const lowest = points.reduce((low, point) => (point.y > low.y ? point : low));

		let length = 0;
		for (let i = 1; i < points.length; i++) length += distance(points[i - 1], points[i]);

		return (
			lowest.x - first.x > 4 &&
			lowest.y - first.y > 8 &&
			last.x - lowest.x > 12 &&
			lowest.y - last.y > (lowest.y - first.y) * 0.8 && // Nearly back to where it started, or higher.
			length < (distance(first, lowest) + distance(lowest, last)) * 1.3
		);
	}

	/** To add a shape, give it a line to follow and a way to recognise it. */
	const shapes = {
		circle: { guide: 'M50 12a38 38 0 1 1-.01 0', matches: isCircle },
		tick: { guide: 'M18 52l22 26 42-56', matches: isTick }
	};

	/** Presses closer together than this are an accidental double-click. */
	const DOUBLE_CLICK = 500;
	/** How long the button waits for its second press. Some people need a while. */
	const OFFER = 20_000;
</script>

<script lang="ts">
	import { onMount, tick } from 'svelte';

	let {
		children,
		shape = 'circle',
		open = $bindable(false),
		label,
		againLabel = 'Not quite. Follow the dotted line.',
		buttonLabel = 'Open without drawing',
		confirmLabel = 'Press the button again to open',
		color = 'currentColor'
	}: GestureGateProps = $props();

	let content: HTMLElement;
	let veil: HTMLElement;
	let pad: SVGSVGElement;

	let ready = $state(false);
	let drawing = $state(false);
	let missed = $state(false);
	let asked = $state(false);
	let points = $state<Point[]>([]);
	let askedAt = 0;

	onMount(() => {
		// If this script took so long that the frost cleared by itself, leave it clear.
		if (getComputedStyle(veil).opacity === '0') open = true;
		ready = true;
	});

	// A gate that's closed again starts afresh.
	$effect(() => {
		if (open) return;
		cancel();
		missed = false;
		asked = false;
	});

	$effect(() => {
		if (!asked) return;
		const timer = setTimeout(() => (asked = false), OFFER);
		return () => clearTimeout(timer);
	});

	function unlock() {
		// The frost clears from the middle of the pad, wherever that is now.
		const from = pad.getBoundingClientRect();
		const box = veil.getBoundingClientRect();
		veil.style.setProperty('--x', `${from.x + from.width / 2 - box.x}px`);
		veil.style.setProperty('--y', `${from.y + from.height / 2 - box.y}px`);
		open = true;
	}

	function start(event: PointerEvent) {
		// A second finger means they're zooming, not drawing.
		if (drawing || !event.isPrimary) return cancel();
		if (event.button !== 0) return; // Ignore a right-click.
		pad.setPointerCapture(event.pointerId); // Keeps the line going outside the pad.
		drawing = true;
		missed = false;
		asked = false;
		points = [];
		draw(event);
	}

	function draw(event: PointerEvent) {
		if (!drawing || !event.isPrimary) return;
		// Another mouse button joined in, or the first was let go where we couldn't see it.
		if (event.buttons !== 1) return cancel();
		const box = pad.getBoundingClientRect();
		points.push({
			x: ((event.clientX - box.x) / box.width) * 100,
			y: ((event.clientY - box.y) / box.height) * 100
		});
	}

	function finish() {
		if (!drawing) return;
		drawing = false;
		if (shapes[shape].matches(points)) unlock();
		else missed = boxAround(points).size > 10; // Anything smaller is a tap, not a try.
	}

	/** Anything unexpected throws the drawing away. Better to ask again than to open by accident. */
	function cancel() {
		drawing = false;
		points = [];
	}

	async function press() {
		if (!asked) {
			asked = true;
			askedAt = performance.now();
		} else if (performance.now() - askedAt > DOUBLE_CLICK) {
			unlock();
			await tick(); // Let Svelte unlock the content first.
			content.focus({ preventScroll: true }); // The button is going, so move on to what it opened.
		}
	}
</script>

<svelte:window onblur={cancel} />

<div class={['gate', { open, ready }]}>
	<div bind:this={content} class="content" tabindex="-1" inert={ready && !open}>
		{@render children()}
	</div>

	<div bind:this={veil} class="veil" inert={open}>
		<div class="prompt">
			<p role="status">{asked ? confirmLabel : missed ? againLabel : (label ?? `Draw a ${shape} to open`)}</p>
			<svg
				bind:this={pad}
				class={['pad', { missed }]}
				viewBox="0 0 100 100"
				aria-hidden="true"
				role="presentation"
				onpointerdown={start}
				onpointermove={draw}
				onpointerup={finish}
				onpointercancel={cancel}
			>
				<path d={shapes[shape].guide} />
				<polyline points={points.map(({ x, y }) => `${x},${y}`).join(' ')} style:stroke={color} />
			</svg>
			<!-- Holding Enter down sends lots of presses. Only the first one counts. -->
			<button type="button" onclick={press} onkeydown={(event) => event.repeat && event.preventDefault()}>{buttonLabel}</button>
		</div>
	</div>
</div>

<style>
	/* The frost and the content share one space, so the gate always has room for both. */
	.gate {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		isolation: isolate; /* Keeps the frost from covering anything outside the gate. */
		border-radius: inherit; /* Inside a rounded box, the frost is rounded too. */
	}

	.content,
	.veil {
		grid-area: 1 / 1;
		min-width: 0;
	}

	.gate:not(.open) {
		overflow: clip; /* Stops the blur spreading past the edges. */
	}

	.gate:not(.open) .content {
		filter: blur(12px);
	}

	/* Until the script is ready, nobody can open the gate. After ten seconds, it opens by itself. */
	.gate:not(.ready) .content {
		animation: sharpen 0s 10s forwards;
	}

	.gate:not(.ready) .veil {
		animation: lift 0s 10s forwards;
	}

	@keyframes sharpen {
		to {
			filter: none;
		}
	}

	@keyframes lift {
		to {
			opacity: 0; /* The script checks for this. */
			visibility: hidden;
		}
	}

	.content:focus-visible {
		outline-offset: -3px;
	}

	.veil {
		color-scheme: light dark;
		--ink: light-dark(#111827, #f9fafb);
		--frost: light-dark(#f8fafc, #111827);
		z-index: 1;
		display: grid;
		border-radius: inherit;
		background: color-mix(in srgb, var(--frost) 72%, transparent);
		color: var(--ink);
	}

	:global([data-theme='light']) .veil {
		color-scheme: light;
	}
	:global([data-theme='dark']) .veil {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .veil {
		color-scheme: light;
	}

	/* Sticky keeps the pad on screen when the content is taller than the window. */
	.prompt {
		position: sticky;
		top: 1rem;
		bottom: 1rem;
		align-self: center;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: center;
		gap: 0.75rem;
		padding: 1rem;
		text-align: center;
		overflow-wrap: anywhere; /* Breaks a word only if it can't fit on a line of its own. */
	}

	p {
		display: grid;
		align-items: end;
		min-height: 3em; /* Room for two lines, so the pad stays put when the words change. */
		margin: 0;
		font-weight: 600;
		line-height: 1.5;
	}

	/* Only the pad stops a finger from scrolling. The rest of the frost still scrolls the page. */
	.pad {
		width: min(10rem, 100%);
		overflow: visible;
		border-radius: 1.25rem;
		background: color-mix(in srgb, currentColor 6%, transparent);
		fill: none;
		stroke: currentColor;
		stroke-width: 4;
		stroke-linecap: round;
		stroke-linejoin: round;
		cursor: crosshair;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
	}

	path {
		stroke-width: 2.5;
		stroke-dasharray: 0.1 6;
		opacity: 0.6;
	}

	.missed polyline {
		opacity: 0;
		transition: opacity 0.5s;
	}

	button {
		box-sizing: border-box;
		max-width: 100%;
		padding: 0.625rem 1rem;
		border: 1px solid currentColor;
		border-radius: 0.5rem;
		background: var(--frost);
		color: inherit;
		font: inherit;
		font-size: 0.875rem;
		cursor: pointer;
	}

	button:focus-visible {
		outline: 3px solid currentColor;
		outline-offset: 3px;
	}

	.open .veil {
		visibility: hidden;
	}

	@property --gesture-gate-hole {
		syntax: '<percentage>';
		inherits: false;
		initial-value: 0%;
	}

	@media (prefers-reduced-motion: no-preference) {
		/* A hole in the frost, growing from where you drew. 100% is the farthest corner. */
		.open .veil {
			--gesture-gate-hole: 100%;
			mask: radial-gradient(circle at var(--x, 50%) var(--y, 50%), transparent var(--gesture-gate-hole), black calc(var(--gesture-gate-hole) + 15%));
			transition: 1.2s ease-in-out;
			transition-property: --gesture-gate-hole, visibility; /* It stays visible until the end. */
		}

		.open .content {
			transition: filter 0.6s;
		}
	}

	/* Without JavaScript nobody could clear the frost, so don't show it. */
	@media (scripting: none) {
		.veil {
			display: none;
		}

		.gate:not(.open) .content {
			filter: none;
		}
	}
</style>
