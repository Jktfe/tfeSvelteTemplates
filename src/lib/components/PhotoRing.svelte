<!--
  PhotoRing — a ring of pictures in 3D. Drag it, swipe it, press a picture, or
  use the buttons to spin it round.

  With less motion, it changes pictures without spinning. Without JavaScript,
  the pictures sit in a row that you can scroll.

  No dependencies beyond Svelte 5.
  Start with <PhotoRing photos={[{ src: '/beach.jpg', alt: 'A beach' }, …]} />.
-->
<script lang="ts" module>
	export interface Photo {
		src: string;
		/** What's in the picture. It's shown under the ring, and screen readers use it. */
		alt: string;
	}

	export interface PhotoRingProps {
		/** Six to twelve look best. */
		photos: Photo[];
		/** What the pictures are of, for screen readers. */
		label?: string;
		/** The shape of every picture: its width, then its height. */
		ratio?: string;
	}
</script>

<script lang="ts">
	let { photos, label = 'Photos', ratio = '4 / 3' }: PhotoRingProps = $props();

	/** How many pictures it has turned past. It can go below 0, or past the last one, and just keeps going round. */
	let turn = $state(0);
	const count = $derived(photos.length);
	/** The picture at the front. */
	const front = $derived(((Math.round(turn) % count) + count) % count);
	/** From the middle of the ring to a picture, in picture widths, so that their edges just meet. */
	const radius = $derived(0.55 / Math.tan(Math.PI / Math.max(count, 3)));

	/** 1 at the front, and 0 at the back. */
	const nearness = (i: number) => (1 + Math.cos(((i - turn) / count) * 2 * Math.PI)) / 2;

	/** Spins a picture to the front, whichever way is shorter. */
	function show(i: number) {
		const steps = i - front;
		turn = Math.round(turn) + steps - Math.round(steps / count) * count;
	}

	let ring: HTMLElement;

	/** Reads the angle that's on the screen, because the ring may still be spinning when it's grabbed. */
	function catchIt() {
		const { m11, m31 } = new DOMMatrix(getComputedStyle(ring).transform);
		turn = (-Math.atan2(m31, m11) / (2 * Math.PI)) * count;
	}

	/** The drag that's going on, if there is one. */
	let drag = $state.raw<{ x: number; time: number; width: number; speed: number; moved: boolean }>();

	function grab(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (!event.isPrimary || event.button !== 0) return;
		const width = event.currentTarget.querySelector('li')?.offsetWidth ?? 1;
		drag = { x: event.clientX, time: event.timeStamp, width, speed: 0, moved: false };
	}

	function pull(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (!event.buttons) drag = undefined; // They let go outside.
		if (!drag || !event.isPrimary) return;
		const distance = (drag.x - event.clientX) / drag.width; // In pictures.
		if (!drag.moved && Math.abs(distance) < 0.03) return; // It's still a press.
		event.currentTarget.setPointerCapture(event.pointerId);
		if (!drag.moved) catchIt();
		turn += distance;
		const speed = distance / Math.max(event.timeStamp - drag.time, 1);
		drag = { ...drag, x: event.clientX, time: event.timeStamp, speed, moved: true };
	}

	function letGo(event: PointerEvent) {
		if (!drag || !event.isPrimary) return;
		// A quick flick goes further, by two pictures at most. It isn't one if they stopped first, or the page took over to scroll.
		const flick = event.type === 'pointerup' && event.timeStamp - drag.time < 100;
		const extra = flick ? Math.min(2, Math.max(-2, drag.speed * 250)) : 0;
		if (drag.moved) turn = Math.round(turn + extra);
		drag = undefined;
	}
</script>

<div class="photo-ring" role="group" aria-roledescription="carousel" aria-label={label} style:--radius={radius} style:--ratio={ratio}>
	<!-- Dragging is an extra. The buttons below do the same for keyboards and screen readers. -->
	<div class="window" role="presentation" onpointerdown={grab} onpointermove={pull} onpointerup={letGo} onpointercancel={letGo}>
		<div class="stand">
			<ul role="list" bind:this={ring} class={{ held: drag?.moved }} style:--angle="{(-turn / (count || 1)) * 360}deg">
				{#each photos as photo, i (i)}
					<li style:--place="{(i / count) * 360}deg" style:--nearness={nearness(i)}>
						<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
						<img src={photo.src} alt={photo.alt} draggable="false" onclick={() => show(i)} />
					</li>
				{/each}
			</ul>
		</div>
	</div>

	<div class="controls">
		<button type="button" aria-label="Previous picture" hidden={count < 2} onclick={() => (turn = Math.round(turn) - 1)}>←</button>
		<p role="status">
			{#if count}{photos[front].alt} {#if count > 1}<small>{front + 1} of {count}</small>{/if}{/if}
		</p>
		<button type="button" aria-label="Next picture" hidden={count < 2} onclick={() => (turn = Math.round(turn) + 1)}>→</button>
	</div>
</div>

<style>
	.photo-ring {
		container-type: inline-size; /* So 100cqi is as wide as the ring's own space. */
		width: 100%; /* Without this, it has no width at all in a flex row. */
	}

	.window {
		overflow: hidden;
		padding-block: 3rem;
		perspective: 60rem; /* How far away you are. */
		cursor: grab;
		touch-action: pan-y pinch-zoom; /* A sideways swipe spins it. The page still scrolls and zooms. */
		user-select: none;
		-webkit-user-select: none;
	}

	.window:active {
		cursor: grabbing;
	}

	/* The stand tips the ring to show its far side, and moves it back so the front picture is life-size. */
	.stand {
		--width: min(18rem, 60cqi);
		width: var(--width);
		margin: 0 auto;
		transform-style: preserve-3d; /* Without this, the ring would be a flat picture. */
		transform: rotateX(-8deg) translateZ(calc(var(--width) * var(--radius) * -1));
	}

	/* The ring only spins. */
	ul {
		position: relative;
		aspect-ratio: var(--ratio);
		margin: 0;
		padding: 0;
		list-style: none;
		transform-style: preserve-3d;
		transform: rotateY(var(--angle));
	}

	/* Every picture starts in the middle, turns to face its own way, and moves out to the edge. */
	li {
		position: absolute;
		inset: 0;
		transform: rotateY(var(--place)) translateZ(calc(var(--width) * var(--radius)));
		filter: brightness(calc(0.45 + 0.55 * var(--nearness)));
	}

	img {
		display: block;
		width: 100%;
		height: 100%;
		border-radius: 0.5rem;
		object-fit: cover;
	}

	@media (prefers-reduced-motion: no-preference) {
		ul:not(.held),
		ul:not(.held) li {
			transition:
				transform 0.7s cubic-bezier(0.2, 0.8, 0.3, 1),
				filter 0.7s;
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

	/* Without JavaScript it can't spin, so lay the pictures out in a row to scroll. */
	@media (scripting: none) {
		.window {
			overflow-x: auto;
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
			aspect-ratio: var(--ratio);
			transform: none;
			filter: none;
		}

		.controls {
			display: none;
		}
	}
</style>
