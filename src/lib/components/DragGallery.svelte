<!--
  DragGallery — a strip of negatives, with a magnifying glass in the middle.
  Drag the film along, and whichever frame is under the glass turns into a
  proper photo, with a large print above.

  Fingers and trackpads use the browser's own scrolling. The code
  below adds the mouse, the buttons, and knowing which frame is under the glass.
  With less motion, it goes straight there. Without JavaScript, it's a row of
  ordinary photos.

  No dependencies beyond Svelte 5.
  Start with <DragGallery photos={[{ src: '/pie.jpg', alt: 'A slice of pie' }, …]} />.
-->
<script lang="ts" module>
	export interface FilmPhoto {
		src: string;
		/** What it shows, for people who can't see it. */
		alt: string;
		/** Words to go under the large print. */
		text?: string;
	}

	export interface DragGalleryProps {
		photos: FilmPhoto[];
		/** Which frame is under the glass, counting from 0. Use bind:index to read it, or to move the film yourself. */
		index?: number;
		/** What the photos are of, for screen readers. */
		label?: string;
	}
</script>

<script lang="ts">
	let { photos, index = $bindable(0), label = 'Photos' }: DragGalleryProps = $props();

	let film: HTMLElement;
	/** The frame under the glass right now. While the film is moving, index is where it's going. */
	let seen = $state(0);
	/** The last frame we moved to. It's -1 until the film is on the page. */
	let front = -1;
	let animation = 0;
	/** Where the mouse is, while its button is down. */
	let drag: { x: number; moved: boolean } | undefined;
	/** While we move the film ourselves, the browser mustn't pull it into place. */
	let loose = $state(false);
	/** Where it was when a finger or a trackpad caught it, or -1. */
	let caught = -1;

	/** How far to scroll to put a frame under the glass. */
	function middleOf(frame: HTMLElement) {
		return frame.offsetLeft + frame.offsetWidth / 2 - film.clientWidth / 2;
	}

	/** Which frame is closest to the glass? */
	function nearest() {
		const distances = ([...film.children] as HTMLElement[]).map((frame) => Math.abs(middleOf(frame) - film.scrollLeft));
		return Math.max(0, distances.indexOf(Math.min(...distances)));
	}

	function slideTo(i: number) {
		const frame = film.children[i] as HTMLElement | undefined;
		if (!frame) return;
		const jump = front < 0 || matchMedia('(prefers-reduced-motion: reduce)').matches;
		front = index = i;
		loose = true;
		caught = -1;
		let at = film.scrollLeft;
		let before = performance.now();
		cancelAnimationFrame(animation);
		animation = requestAnimationFrame(function slide(now) {
			// Each moment it covers a share of what's left, so it slows down as it gets there.
			const left = middleOf(frame) - at;
			at += jump ? left : left * (1 - Math.exp(-Math.max(0, now - before) / 90));
			before = now;
			film.scrollLeft = at;
			if (Math.abs(left) > 0.5 && !jump) animation = requestAnimationFrame(slide);
			else loose = false;
		});
	}

	// Somebody pressed a button, or your own code changed the index.
	$effect(() => {
		const i = Math.min(Math.max(0, index), photos.length - 1);
		if (i !== front) slideTo(i);
	});
	$effect(() => () => {
		cancelAnimationFrame(animation);
		caught = -1;
	});

	function scrolled() {
		seen = nearest();
		// Wait until their scroll has begun. Any sooner, and the browser would make it jump into place.
		if (caught >= 0 && Math.abs(film.scrollLeft - caught) > 1) {
			caught = -1;
			loose = false;
		}
		// If we're sliding it somewhere, index already says where. Otherwise, somebody's moving it by hand.
		if (!loose || drag) front = index = seen;
	}

	/** Somebody has taken hold of it while it was moving, so stop, and leave it to them. */
	function catchIt() {
		if (!loose || drag) return;
		cancelAnimationFrame(animation);
		caught = film.scrollLeft;
	}

	/** They might have been scrolling the page instead. If the film hasn't moved, let it carry on. */
	function carryOn() {
		setTimeout(() => caught >= 0 && slideTo(front), 100);
	}

	function push(event: WheelEvent) {
		if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return; // That's for the page.
		catchIt();
		carryOn();
	}

	/** The arrow keys move one at a time, like the buttons. */
	function arrows(event: KeyboardEvent) {
		if (event.altKey || event.ctrlKey || event.metaKey) return; // Those are the browser's.
		let step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
		if (!step) return;
		event.preventDefault();
		if (getComputedStyle(film).direction === 'rtl') step = -step;
		index = Math.min(Math.max(0, index + step), photos.length - 1);
	}

	function grab(event: PointerEvent) {
		if (event.pointerType !== 'mouse') return catchIt(); // Fingers scroll it already.
		if (event.button !== 0) return;
		cancelAnimationFrame(animation);
		drag = { x: event.clientX, moved: false };
	}

	function pull(event: PointerEvent) {
		if (!drag) return;
		if (!event.buttons) return letGo(event); // They let go, and nobody told us.
		const x = event.clientX - drag.x;
		if (!drag.moved && Math.abs(x) < 5) return; // It's still a press.
		film.setPointerCapture(event.pointerId);
		loose = true;
		film.scrollLeft -= x;
		drag = { x: event.clientX, moved: true };
	}

	function letGo(event: PointerEvent) {
		if (caught >= 0) {
			if (event.type === 'pointerup') slideTo(nearest()); // They only tapped it.
			else carryOn(); // The browser is scrolling something: either the film or the page.
		}
		if (!drag) return;
		// If they dragged, settle on the nearest frame. If they pressed one, bring it to the glass.
		const pressed = drag.moved || event.type !== 'pointerup' ? -1 : [...film.children].findIndex((frame) => frame.contains(event.target as Node));
		drag = undefined;
		slideTo(pressed < 0 ? nearest() : pressed);
	}
</script>

<!-- They might move off the film before they let go, so listen everywhere. -->
<svelte:window onpointerup={letGo} onpointercancel={letGo} />

<div class="tfe-film">
	{#if photos[seen]}
		<figure>
			<!-- The strip below already describes every photo, so this one doesn't need to. -->
			<img src={photos[seen].src} alt="" />
			<figcaption>{photos[seen].text}</figcaption>
		</figure>
	{/if}

	<div class="tfe-film-table">
		<!-- The arrow keys move it, so Tab needs to reach it. It's still a list, and the buttons do the same job. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<ul
			bind:this={film}
			class={{ 'tfe-film-loose': loose }}
			role="list"
			aria-label={label}
			tabindex="0"
			onscroll={scrolled}
			onpointerdown={grab}
			onwheel={push}
			onkeydown={arrows}
			onpointermove={pull}
		>
			{#each photos as photo, i (i)}
				<li aria-current={i === seen}><img src={photo.src} alt={photo.alt} draggable="false" /></li>
			{/each}
		</ul>
		{#if photos.length}
			<div class="tfe-film-sheet"></div>
			<div class="tfe-film-sheet tfe-film-orange"></div>
			<div class="tfe-film-glass"></div>
		{/if}
	</div>

	{#if photos.length > 1}
		<div class="tfe-film-buttons">
			<button type="button" aria-disabled={index <= 0} onclick={() => index > 0 && index--}>Previous</button>
			<p role="status"><span class="tfe-film-hidden">{photos[seen]?.alt}.</span> {seen + 1} of {photos.length}</p>
			<button type="button" aria-disabled={index >= photos.length - 1} onclick={() => index < photos.length - 1 && index++}>Next</button>
		</div>
	{/if}
</div>

<style>
	.tfe-film {
		--tall: 5.5rem; /* How tall each frame is. */
		--edge: 1.1rem; /* The edges of the film, where the holes are. */
		--glass: calc(var(--tall) * 1.2); /* How wide the magnifying glass is. */
		position: relative;
		width: 100%;
	}

	figure {
		width: min(34rem, 100% - 2rem);
		margin: 0 auto;
		text-align: center;
	}
	/* The prints can be any shape. They all get the same space, so nothing jumps about. */
	figure img {
		display: block;
		width: 100%;
		aspect-ratio: 3 / 2;
		object-fit: contain;
	}
	figcaption {
		min-height: 3lh; /* Room for the longest, or the film would jump up and down. */
		padding-top: 0.75rem;
		overflow-wrap: anywhere;
	}

	.tfe-film-table {
		position: relative;
		isolation: isolate;
		forced-color-adjust: none; /* The sheets need their own colours to work. */
	}

	ul {
		/* One square hole. It repeats along both edges of the film. */
		--hole: linear-gradient(90deg, transparent 0.3rem, #f7f3ea 0.3rem 0.7rem, transparent 0.7rem);
		position: relative; /* So the frames measure their places from here. */
		display: flex;
		margin: 0;
		padding: var(--edge) calc(50% - var(--tall) * 0.75 - 2px); /* Room for the first and last to reach the glass. */
		background:
			var(--hole) 0 0.3rem / 1rem 0.5rem repeat-x local,
			var(--hole) 0 calc(100% - 0.3rem) / 1rem 0.5rem repeat-x local,
			#4a2412; /* "local" makes the holes move with the film. */
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
		list-style: none;
		cursor: grab;
		user-select: none;
		-webkit-user-select: none;
	}
	ul::-webkit-scrollbar {
		display: none;
	}
	.tfe-film-loose {
		scroll-snap-type: none;
	}
	ul:active {
		cursor: grabbing;
	}

	li {
		flex: none;
		margin: 0;
		padding: 0 2px;
		scroll-snap-align: center;
	}
	li img {
		display: block;
		width: calc(var(--tall) * 1.5);
		height: var(--tall);
		object-fit: cover;
	}

	/* Two sheets over the photos. White takes each colour away from white, which makes a negative.
	   Orange is the colour of the film. Both have a hole in the middle, so you see the real photo there. */
	.tfe-film-sheet {
		position: absolute;
		inset: var(--edge) 0;
		background: #fff;
		mix-blend-mode: difference;
		-webkit-mask: radial-gradient(circle, transparent calc(var(--glass) / 2 - 1px), #000 calc(var(--glass) / 2));
		mask: radial-gradient(circle, transparent calc(var(--glass) / 2 - 1px), #000 calc(var(--glass) / 2));
	}
	.tfe-film-orange {
		background: #f3a261;
		mix-blend-mode: multiply;
	}

	.tfe-film-glass {
		position: absolute;
		top: 50%;
		left: 50%;
		box-sizing: border-box;
		width: calc(var(--glass) + 0.8rem);
		aspect-ratio: 1;
		border: 0.4rem solid #10151f;
		border-radius: 50%;
		box-shadow:
			0 0.4rem 1rem rgb(0 0 0 / 0.35),
			inset 0 0 0.9rem rgb(0 0 0 / 0.45);
		transform: translate(-50%, -50%);
	}
	/* They're only there to look through. Hands go straight to the film. */
	.tfe-film-sheet,
	.tfe-film-glass {
		pointer-events: none;
	}

	.tfe-film-buttons {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 0.5rem;
		margin-top: 1.25rem;
	}
	.tfe-film-buttons p {
		min-width: 4rem;
		margin: 0;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	/* Only for screen readers. */
	.tfe-film-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	button {
		min-height: 2.75rem;
		padding: 0 1.1rem;
		border: 1px solid;
		border-radius: 99px;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	button[aria-disabled='true'] {
		opacity: 0.4;
		cursor: default;
	}
	button:focus-visible,
	ul:focus-visible {
		outline: 3px solid;
		outline-offset: 3px;
	}

	/* Without JavaScript, nothing can tell which frame is under the glass. So show them all as photos. */
	@media (scripting: none) {
		.tfe-film {
			--tall: 11rem;
		}
		figure,
		.tfe-film-sheet,
		.tfe-film-glass,
		.tfe-film-buttons {
			display: none;
		}
	}
</style>
