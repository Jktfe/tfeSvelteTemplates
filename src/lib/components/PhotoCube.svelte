<!--
  PhotoCube — six pictures on the sides of a cube. Drag it any way you like,
  press a side to bring it to the front, or use the buttons.

  With less motion, it changes sides without turning. Without JavaScript, the
  pictures sit in a row that you can scroll.

  No dependencies beyond Svelte 5.
  Start with <PhotoCube photos={[{ src: '/beach.jpg', alt: 'A beach' }, …]} />.
-->
<script lang="ts" module>
	export interface Photo {
		src: string;
		/** What's in the picture. It's shown under the cube, and screen readers use it. */
		alt: string;
	}

	export interface PhotoCubeProps {
		/** Six pictures: the front, right, back, left, top and bottom. With fewer, they repeat. */
		photos: Photo[];
		/** What the pictures are of, for screen readers. */
		label?: string;
	}
</script>

<script lang="ts">
	let { photos, label = 'Photos' }: PhotoCubeProps = $props();

	const sides = $derived(photos.length ? Array.from({ length: 6 }, (_, i) => photos[i % photos.length]) : []);

	/** How far the cube is tipped up or down, and turned left or right, in degrees. */
	let tip = $state(0);
	let turn = $state(0);

	/** The side at the front. The four round the middle come first, then the top and the bottom. */
	const front = $derived.by(() => {
		if (tip < -45) return 4;
		if (tip > 45) return 5;
		return ((Math.round(-turn / 90) % 4) + 4) % 4;
	});

	/** Turns a side to the front, the right way up, whichever way round is shorter. */
	function show(side: number) {
		tip = side === 4 ? -90 : side === 5 ? 90 : 0;
		const target = side < 4 ? side * -90 : 0;
		turn = target + Math.round((turn - target) / 360) * 360;
	}

	function move(right: number, down: number) {
		turn += right;
		tip = Math.min(90, Math.max(-90, tip - down)); // It stops at the top and the bottom.
	}

	let cube: HTMLElement;

	/** Reads the angles that are on the screen, because the cube may still be turning when it's grabbed. */
	function catchIt() {
		const { m11, m22, m23, m31 } = new DOMMatrix(getComputedStyle(cube).transform);
		tip = (Math.atan2(m23, m22) * 180) / Math.PI;
		turn = (Math.atan2(m31, m11) * 180) / Math.PI;
	}

	/** The drag that's going on, if there is one. The speeds are in degrees for each millisecond. */
	let drag = $state.raw<{ x: number; y: number; time: number; right: number; down: number; moved: boolean }>();

	function grab(event: PointerEvent) {
		if (!event.isPrimary || event.button !== 0) return;
		drag = { x: event.clientX, y: event.clientY, time: event.timeStamp, right: 0, down: 0, moved: false };
	}

	function pull(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (!event.buttons) drag = undefined; // They let go outside.
		if (!drag || !event.isPrimary) return;
		const x = event.clientX - drag.x;
		const y = event.clientY - drag.y;
		if (!drag.moved && Math.hypot(x, y) < 5) return; // It's still a press.
		event.currentTarget.setPointerCapture(event.pointerId);
		if (!drag.moved) catchIt();
		// Dragging right across the cube is a quarter turn.
		const degrees = 90 / (event.currentTarget.querySelector('li')?.offsetWidth || 1);
		move(x * degrees, y * degrees);
		const time = Math.max(event.timeStamp - drag.time, 1);
		drag = {
			x: event.clientX,
			y: event.clientY,
			time: event.timeStamp,
			right: (x * degrees) / time,
			down: (y * degrees) / time,
			moved: true
		};
	}

	function letGo(event: PointerEvent) {
		if (!drag || !event.isPrimary) return;
		// A quick flick goes further, by a quarter turn at most. It isn't one if they stopped first, or the page took over to scroll.
		const flick = event.type === 'pointerup' && event.timeStamp - drag.time < 100;
		const extra = (speed: number) => Math.min(90, Math.max(-90, speed * 200));
		if (drag.moved && flick) move(extra(drag.right), extra(drag.down));
		if (drag.moved) show(front);
		drag = undefined;
	}
</script>

<div class="photo-cube" role="group" aria-roledescription="carousel" aria-label={label}>
	<!-- Dragging is an extra. The buttons below do the same for keyboards and screen readers. -->
	<div class="window" role="presentation" onpointerdown={grab} onpointermove={pull} onpointerup={letGo} onpointercancel={letGo}>
		<div class="stand">
			<ul role="list" bind:this={cube} class={{ held: drag?.moved }} style:--tip="{tip}deg" style:--turn="{turn}deg">
				{#each sides as photo, i (i)}
					<li>
						<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
						<img src={photo.src} alt={photo.alt} draggable="false" onclick={() => show(i)} />
					</li>
				{/each}
			</ul>
		</div>
	</div>

	<div class="controls">
		<button type="button" aria-label="Previous picture" hidden={photos.length < 2} onclick={() => show((front + 5) % 6)}>←</button>
		<p role="status">
			{#if sides.length}{sides[front].alt} {#if photos.length > 1}<small>{front + 1} of 6</small>{/if}{/if}
		</p>
		<button type="button" aria-label="Next picture" hidden={photos.length < 2} onclick={() => show((front + 1) % 6)}>→</button>
	</div>
</div>

<style>
	.photo-cube {
		container-type: inline-size; /* So 100cqi is as wide as the cube's own space. */
		width: 100%; /* Without this, it has no width at all in a flex row. */
	}

	.window {
		--width: min(16rem, 55cqi);
		overflow: hidden;
		padding-block: calc(var(--width) * 0.35); /* Room for the corners as they swing round. */
		perspective: 60rem; /* How far away you are. */
		cursor: grab;
		touch-action: pan-y pinch-zoom; /* A sideways swipe turns it. The page still scrolls and zooms. */
		user-select: none;
		-webkit-user-select: none;
	}

	.window:active {
		cursor: grabbing;
	}

	/* The stand moves the cube back by half its depth, and shows a corner so it's clearly a cube. */
	.stand {
		width: var(--width);
		margin: 0 auto;
		transform-style: preserve-3d; /* Without this, the cube would be a flat picture. */
		transform: translateZ(calc(var(--width) / -2)) rotateX(-16deg) rotateY(-24deg);
	}

	/* The cube only tips and turns. */
	ul {
		position: relative;
		aspect-ratio: 1;
		margin: 0;
		padding: 0;
		list-style: none;
		transform-style: preserve-3d;
		transform: rotateX(var(--tip)) rotateY(var(--turn));
	}

	/* Every side starts in the middle, turns to face its own way, and moves out by half the cube. */
	li {
		position: absolute;
		inset: 0;
		transform: var(--face) translateZ(calc(var(--width) / 2));
	}

	li:nth-child(1) {
		--face: rotateY(0deg);
	}
	li:nth-child(2) {
		--face: rotateY(90deg);
	}
	li:nth-child(3) {
		--face: rotateY(180deg);
	}
	li:nth-child(4) {
		--face: rotateY(-90deg);
	}
	li:nth-child(5) {
		--face: rotateX(90deg);
	}
	li:nth-child(6) {
		--face: rotateX(-90deg);
	}

	img {
		display: block;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		border: 0.3rem solid white;
		background: white; /* So you can't see through a picture with clear parts. */
		object-fit: cover;
	}

	@media (prefers-reduced-motion: no-preference) {
		ul:not(.held) {
			transition: transform 0.8s cubic-bezier(0.2, 0.8, 0.3, 1);
		}
	}

	.controls {
		display: flex;
		align-items: start; /* The buttons stay put when the words take up two lines. */
		justify-content: center;
		gap: 1rem;
	}

	p {
		flex: 0 1 16rem;
		min-width: 0;
		margin: 0;
		overflow-wrap: anywhere;
		text-align: center;
	}

	/* When space is tight, the words go under the buttons. */
	@container (max-width: 14rem) {
		.controls {
			flex-wrap: wrap;
		}

		p {
			flex-basis: 100%;
			order: 1;
		}
	}

	small {
		display: block;
		opacity: 0.75;
	}

	button {
		flex: none;
		width: 2.75rem;
		height: 2.75rem;
		border: 1px solid;
		border-radius: 50%;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	button:focus-visible {
		outline: 3px solid;
		outline-offset: 3px;
	}

	/* Without JavaScript it can't turn, so lay the pictures out in a row to scroll. */
	@media (scripting: none) {
		.window {
			overflow-x: auto;
			padding-block: 1rem;
		}

		.stand {
			width: max-content;
			transform: none;
		}

		ul {
			display: flex;
			gap: 1rem;
			aspect-ratio: auto;
			transform: none;
		}

		li {
			position: static;
			width: var(--width);
			aspect-ratio: 1;
			transform: none;
		}

		.controls {
			display: none;
		}
	}
</style>
