<!--
  DomeGallery — a globe covered in pictures. Drag it any way you like, let go
  and it carries on, and press a picture to see it large.

  With the keyboard, Tab goes through the pictures, and the globe turns to show
  each one. With less motion, it turns without spinning. Without JavaScript, the
  pictures sit in rows.

  No dependencies beyond Svelte 5.
  Start with <DomeGallery photos={[{ src: '/beach.jpg', alt: 'A beach' }, …]} />.
-->
<script lang="ts" module>
	export interface DomePhoto {
		src: string;
		/** What's in the picture. It's shown under the large one, and screen readers use it. */
		alt: string;
	}

	export interface DomeGalleryProps {
		/** Any number. They repeat until the globe is covered. */
		photos: DomePhoto[];
		/** What the pictures are of, for screen readers. */
		label?: string;
	}

	/** Which way something faces. Both are angles in degrees, like the lines on a map of the world. */
	interface Direction {
		across: number;
		up: number;
	}

	/** Where a picture goes, and how wide its top and bottom edges are, in pictures. */
	interface Place extends Direction {
		top: number;
		bottom: number;
	}

	const radian = 180 / Math.PI; // In degrees. JavaScript's sums need angles in radians.

	/** Finds the places in rows, from the middle of the globe out to the top and bottom. */
	function findPlaces(step: number) {
		const places: Place[] = [];
		const half = Math.tan(step / 2 / radian); // Half a picture, if the globe's radius is 1.
		for (let row = 0; row * step < 89; row++) {
			// Rows get shorter near the top, so they have fewer pictures, and each one is narrower at its top edge.
			const count = Math.round((360 / step) * Math.cos(((row - 0.25) * step) / radian));
			const edge = (up: number) => (Math.tan(Math.PI / count) * (Math.cos(up / radian) - half * Math.sin(up / radian))) / half;
			for (const up of row ? [row * step, -row * step] : [0]) {
				for (let i = 0; i < count; i++) places.push({ across: (i * 360) / count, up, top: edge(up), bottom: edge(-up) });
			}
		}
		// A round one closes each end.
		return [...places, { across: 0, up: 90, top: 1, bottom: 1 }, { across: 0, up: -90, top: 1, bottom: 1 }];
	}

	/** How close two places are: 1000 if they're the same, and -1000 on opposite sides. */
	function closeness(a: Direction, b: Direction) {
		const across = Math.cos((a.across - b.across) / radian);
		const level = Math.cos(a.up / radian) * Math.cos(b.up / radian);
		return Math.round(1000 * (Math.sin(a.up / radian) * Math.sin(b.up / radian) + level * across));
	}

	/** Shares the pictures out. Once they've all been used, it repeats whichever is furthest from its other copies. */
	function share(photos: DomePhoto[], places: Place[]) {
		if (!photos.length) return [];
		const used: Direction[][] = photos.map(() => []);
		return places.map((place, i) => {
			const closest = used.map((copies) => Math.max(...copies.map((copy) => closeness(copy, place))));
			const pick = i < photos.length ? i : closest.indexOf(Math.min(...closest));
			used[pick].push(place);
			return { ...place, photo: photos[pick], repeat: i >= photos.length };
		});
	}
</script>

<script lang="ts">
	let { photos, label = 'Photos' }: DomeGalleryProps = $props();

	/** The angle from one picture to the next. With a lot of pictures, it gets smaller to make room. */
	const step = $derived.by(() => {
		let rows = 5; // From the middle to the top. That's 136 places.
		while (findPlaces(90 / rows).length < photos.length) rows++;
		return 90 / rows;
	});
	/** From the middle of the globe to a picture, in picture widths. It leaves a small gap between them. */
	const radius = $derived(0.55 / Math.tan(step / 2 / radian));
	const tiles = $derived(share(photos, findPlaces(step)));

	/** Which way the globe faces, in degrees. `across` keeps counting as it goes round, and `up` stops at the top and bottom. */
	let facing = $state.raw<Direction>({ across: 0, up: 12 });
	let globe: HTMLElement;

	function turnTo(across: number, up: number) {
		facing = { across, up: Math.min(90, Math.max(-90, up)) };
	}

	/** Turns a picture to the front, whichever way is shorter. */
	function show(place: Direction) {
		const turn = place.across - facing.across;
		turnTo(facing.across + turn - Math.round(turn / 360) * 360, place.up);
	}

	/** Stops the globe where it is on the screen. Says whether it was moving. */
	function catchIt() {
		const { m11, m22, m23, m31 } = new DOMMatrix(getComputedStyle(globe).transform);
		const goingTo = facing;
		show({ across: -Math.atan2(m31, m11) * radian, up: -Math.atan2(m23, m22) * radian });
		return closeness(goingTo, facing) < 999;
	}

	/** The drag that's going on, if there is one. Speeds are in degrees per millisecond. */
	let drag = $state.raw<{ x: number; y: number; time: number; across: number; up: number; moved: boolean }>();
	/** Letting go after a drag counts as a click, and so does stopping the globe. Neither should open a picture. */
	let ignoreClick = false;

	function grab(event: PointerEvent) {
		if (!event.isPrimary || event.button !== 0) return;
		ignoreClick = catchIt(); // A finger on a spinning globe stops it.
		drag = { x: event.clientX, y: event.clientY, time: event.timeStamp, across: 0, up: 0, moved: false };
	}

	function pull(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (!event.buttons) drag = undefined; // They let go outside.
		if (!drag || !event.isPrimary) return;
		const x = event.clientX - drag.x;
		const y = event.clientY - drag.y;
		if (!drag.moved && Math.hypot(x, y) < 5) return; // It's still a press.
		event.currentTarget.setPointerCapture(event.pointerId);
		ignoreClick = true;

		// Turn it just enough to keep the picture under the finger.
		const perPixel = radian / (radius * globe.offsetWidth);
		turnTo(facing.across - x * perPixel, facing.up + y * perPixel);
		const time = Math.max(event.timeStamp - drag.time, 1);
		drag = {
			x: event.clientX,
			y: event.clientY,
			time: event.timeStamp,
			across: (-x * perPixel) / time,
			up: (y * perPixel) / time,
			moved: true
		};
	}

	function letGo(event: PointerEvent) {
		if (!drag || !event.isPrimary) return;
		// A quick flick carries on, by half a turn at most. It isn't one if they stopped first, the page took over to scroll, or they prefer less motion.
		const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const flick = !calm && event.type === 'pointerup' && event.timeStamp - drag.time < 100;
		const further = (speed: number) => Math.min(180, Math.max(-180, speed * 430));
		if (flick) turnTo(facing.across + further(drag.across), facing.up + further(drag.up));
		drag = undefined;
	}

	let dialog: HTMLDialogElement;
	let large = $state.raw<DomePhoto>();

	function open(event: MouseEvent, photo: DomePhoto) {
		if (ignoreClick && event.detail) return; // The keyboard's clicks have a detail of 0.
		large = photo;
		dialog.showModal();
	}
</script>

<div class="tfe-dome" role="group" aria-label={label} style:--radius={radius}>
	<!-- Dragging is an extra. The keyboard can reach every picture without it. -->
	<div class="tfe-dome-window" role="presentation" onpointerdown={grab} onpointermove={pull} onpointerup={letGo} onpointercancel={letGo}>
		<div class="tfe-dome-stand">
			<ul role="list" bind:this={globe} class={{ held: drag }} style:--across="{-facing.across}deg" style:--up="{-facing.up}deg">
				{#each tiles as tile, i (i)}
					<!-- Each picture is only announced once. The repeats are for looks, but you can still press them. -->
					<li
						class={{ repeat: tile.repeat, end: Math.abs(tile.up) === 90 }}
						aria-hidden={tile.repeat || undefined}
						style:--across="{tile.across}deg"
						style:--up="{tile.up}deg"
						style:--top={tile.top}
						style:--bottom={tile.bottom}
					>
						<button
							type="button"
							tabindex={tile.repeat ? -1 : undefined}
							onclick={(event) => open(event, tile.photo)}
							onfocus={(event) => event.currentTarget.matches(':focus-visible') && show(tile)}
						>
							<img src={tile.photo.src} alt={tile.photo.alt} draggable="false" />
						</button>
					</li>
				{/each}
			</ul>
		</div>
	</div>

	<!-- The browser looks after Escape, and puts the keyboard back where it was. -->
	<dialog bind:this={dialog} aria-label={large?.alt} onclick={() => dialog.close()}>
		<img src={large?.src} alt="" />
		<p>{large?.alt}</p>
		<button type="button" aria-label="Close">✕</button>
	</dialog>
</div>

<style>
	.tfe-dome {
		container-type: inline-size; /* So 100cqi is as wide as the dome's own space. */
		width: 100%; /* Asking that means it can't get its width from the pictures. */
	}

	.tfe-dome-window {
		--size: min(38rem, 100cqi); /* How big the globe looks. */
		--depth: calc(var(--size) / 1.45); /* Its radius. It's further away than its front, so it looks smaller. */
		position: relative;
		height: var(--size);
		overflow: hidden;
		overflow: clip; /* Stops the browser scrolling the globe when a picture gets focus. */
		perspective: calc(var(--depth) * 2); /* How far away you are. */
		cursor: grab;
		touch-action: pan-y pinch-zoom; /* A swipe that starts sideways turns the globe. Up or down still scrolls the page. */
		user-select: none;
		-webkit-user-select: none;
	}
	.tfe-dome-window:active {
		cursor: grabbing;
	}

	/* A dark ball behind the pictures, for the gaps. Then a shadow on top of them, for a round look. */
	.tfe-dome-window::before,
	.tfe-dome-window::after {
		content: '';
		position: absolute;
		inset: 1.5% calc(50% - var(--size) * 0.485);
		border-radius: 50%;
		background: #0b0d12;
		pointer-events: none;
	}
	.tfe-dome-window::after {
		background: radial-gradient(circle at 42% 35%, transparent 45%, rgb(0 0 0 / 0.7) 85%);
	}

	/* Moves the globe back, so the picture at the front is life-size. */
	.tfe-dome-stand {
		position: relative; /* In front of the dark ball. */
		width: calc(var(--depth) / var(--radius));
		height: 100%;
		margin: 0 auto;
		transform-style: preserve-3d; /* Without this, the globe would be a flat picture. */
		transform: translateZ(calc(var(--depth) * -1));
	}

	/* The globe only turns. */
	ul {
		position: relative;
		height: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
		transform-style: preserve-3d;
		transform: rotateX(var(--up)) rotateY(var(--across));
	}

	/* Every picture starts in the middle, turns to face its own way, and moves out to the edge. */
	li {
		--widest: max(var(--top), var(--bottom));
		/* Trims the sides, so that each one fits against its neighbours. */
		--trim-top: calc((1 - var(--top) / var(--widest)) * 50%);
		--trim-bottom: calc((1 - var(--bottom) / var(--widest)) * 50%);
		--shape: polygon(
			var(--trim-top) 0,
			calc(100% - var(--trim-top)) 0,
			calc(100% - var(--trim-bottom)) 100%,
			var(--trim-bottom) 100%
		);
		position: absolute;
		top: 50%;
		left: 50%;
		width: calc(var(--widest) * 100%);
		aspect-ratio: var(--widest);
		margin: 0;
		pointer-events: none; /* The trimmed-off corners mustn't get in the way of the pictures next to them. */
		backface-visibility: hidden;
		-webkit-backface-visibility: hidden;
		transform: translate(-50%, -50%) rotateY(var(--across)) rotateX(var(--up)) translateZ(var(--depth));
	}

	.end {
		--shape: circle(50%);
	}

	li button {
		display: block;
		width: 100%;
		height: 100%;
		box-sizing: border-box;
		padding: 0;
		border: 0;
		background: none;
		clip-path: var(--shape);
		cursor: inherit;
		pointer-events: auto;
	}
	li img {
		display: block;
		width: 100%;
		height: 100%;
		box-sizing: border-box;
		object-fit: cover;
	}
	/* A white frame with a blue one inside it shows up on any picture. The trimming would hide an outline. */
	li button:focus-visible {
		padding: 5px;
		background: #fff;
		outline: none;
	}
	li button:focus-visible img {
		padding: 3px;
		background: #1d4ed8;
		clip-path: var(--shape);
	}

	dialog {
		box-sizing: border-box;
		width: min(30rem, 100vw - 2rem);
		max-height: calc(100vh - 2rem);
		margin: auto;
		padding: 0;
		border: 0;
		border-radius: 1rem;
		background: #111;
		color: #fff;
		text-align: center;
	}
	dialog::backdrop {
		background: rgb(0 0 0 / 0.75);
	}
	dialog img {
		display: block;
		width: 100%;
		max-height: 70vh;
		object-fit: contain;
	}
	dialog p {
		margin: 0;
		padding: 1rem;
		font-size: 1.25rem;
		overflow-wrap: anywhere;
	}
	dialog button {
		position: absolute;
		top: 0.5rem;
		right: 0.5rem;
		width: 2.75rem;
		height: 2.75rem;
		border: 0;
		border-radius: 50%;
		background: #111;
		color: #fff;
		font-size: 1.25rem;
		cursor: pointer;
	}
	dialog button:focus-visible {
		outline: 3px solid #fff;
		outline-offset: -6px;
	}

	@media (prefers-reduced-motion: no-preference) {
		ul:not(.held) {
			transition: transform 2s cubic-bezier(0.15, 0.7, 0.3, 1);
		}
		li button {
			transition: transform 0.2s;
		}
		dialog[open] {
			animation: grow 0.25s ease-out;
		}
	}
	@media (prefers-reduced-motion: no-preference) and (hover: hover) {
		li button:hover {
			transform: scale(1.08);
		}
	}
	@keyframes grow {
		from {
			opacity: 0;
			transform: scale(0.6);
		}
	}

	/* Without JavaScript it can't turn, so lay the pictures out in rows. */
	@media (scripting: none) {
		.tfe-dome-window {
			height: auto;
		}
		.tfe-dome-window::before,
		.tfe-dome-window::after,
		.repeat {
			display: none;
		}
		.tfe-dome-stand {
			width: auto;
			transform: none;
		}
		ul {
			display: flex;
			flex-wrap: wrap;
			gap: 0.5rem;
			transform: none;
		}
		li {
			--shape: none;
			position: static;
			width: 7rem;
			aspect-ratio: 1;
			transform: none;
		}
	}
</style>
