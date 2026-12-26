<!--
  MomentumSlider — a row of pictures with some weight to it. Push it and it
  glides, slows down, and settles with one picture in the middle. The others
  turn to face you as they come past.

  Fingers and trackpads use the browser's own scrolling. The code
  below adds the mouse, the buttons, and knowing which picture is in the middle.
  With less motion, it goes straight there. Without JavaScript, it still scrolls.

  No dependencies beyond Svelte 5.
  Start with <MomentumSlider photos={[{ src: '/dog.jpg', alt: 'A dog', title: 'Biscuit' }, …]} />.
-->
<script lang="ts" module>
	export interface MomentumPhoto {
		src: string;
		/** What it shows, for people who can't see it. */
		alt: string;
		/** Words to go underneath. */
		title?: string;
		text?: string;
	}

	export interface MomentumSliderProps {
		photos: MomentumPhoto[];
		/** Which picture is in the middle, counting from 0. Use bind:index to read it, or to move the row yourself. */
		index?: number;
		/** What the pictures are of, for screen readers. */
		label?: string;
	}

	/** How heavy the row feels, in milliseconds. A bigger number glides for longer. */
	const weight = 325;
</script>

<script lang="ts">
	let { photos, index = $bindable(0), label = 'Photos' }: MomentumSliderProps = $props();

	let row: HTMLElement;
	/** The picture the row is on, or on its way to. It's -1 until the row is on the page. */
	let front = -1;
	let frame = 0;
	/** The mouse button that's down, if there is one. The speed is in pixels per millisecond. */
	let drag: { x: number; time: number; speed: number; moved: boolean } | undefined;
	/** While we move the row ourselves, the browser mustn't pull it into place. */
	let loose = $state(false);
	/** Where it was when a finger or a trackpad caught it, or -1. */
	let caught = -1;

	/** How far to scroll to put a picture in the middle. */
	function middleOf(card: HTMLElement) {
		return card.offsetLeft + card.offsetWidth / 2 - row.clientWidth / 2;
	}

	/** Which picture would be in the middle, if the row scrolled this far? */
	function nearest(scroll: number) {
		const distances = ([...row.children] as HTMLElement[]).map((card) => Math.abs(middleOf(card) - scroll));
		return Math.max(0, distances.indexOf(Math.min(...distances)));
	}

	function glideTo(i: number) {
		const card = row.children[i] as HTMLElement | undefined;
		if (!card) return;
		const jump = front < 0 || matchMedia('(prefers-reduced-motion: reduce)').matches;
		front = index = i;
		loose = true;
		caught = -1;
		let at = row.scrollLeft;
		let before = performance.now();
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(function glide(now) {
			// Each moment it covers a share of what's left, so it slows down as it gets there.
			const left = middleOf(card) - at;
			at += jump ? left : left * (1 - Math.exp(-Math.max(0, now - before) / weight));
			before = now;
			row.scrollLeft = at;
			if (Math.abs(left) > 0.5 && !jump) frame = requestAnimationFrame(glide);
			else loose = false;
		});
	}

	// Somebody pressed a button, or your own code changed the index.
	$effect(() => {
		const i = Math.min(Math.max(0, index), photos.length - 1);
		if (i !== front) glideTo(i);
	});
	$effect(() => () => {
		cancelAnimationFrame(frame);
		caught = -1;
	});

	/** A finger or a trackpad scrolled it. */
	function scrolled() {
		// Wait until their scroll has begun. Any sooner, and the browser would make it jump into place.
		if (caught >= 0 && Math.abs(row.scrollLeft - caught) > 1) {
			caught = -1;
			loose = false;
		}
		if (!loose || drag) front = index = nearest(row.scrollLeft);
	}

	/** Somebody has taken hold of it while it was moving, so stop, and leave it to them. */
	function catchIt() {
		if (!loose || drag) return;
		cancelAnimationFrame(frame);
		caught = row.scrollLeft;
	}

	/** They might have been scrolling the page instead. If the row hasn't moved, let it carry on. */
	function carryOn() {
		setTimeout(() => caught >= 0 && glideTo(front), 100);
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
		if (getComputedStyle(row).direction === 'rtl') step = -step;
		index = Math.min(Math.max(0, index + step), photos.length - 1);
	}

	function grab(event: PointerEvent) {
		if (event.pointerType !== 'mouse') return catchIt(); // Fingers scroll it already.
		if (event.button !== 0) return;
		cancelAnimationFrame(frame);
		drag = { x: event.clientX, time: event.timeStamp, speed: 0, moved: false };
	}

	function pull(event: PointerEvent) {
		if (!drag) return;
		if (!event.buttons) return letGo(event); // They let go, and nobody told us.
		const x = event.clientX - drag.x;
		if (!drag.moved && Math.abs(x) < 5) return; // It's still a press.
		row.setPointerCapture(event.pointerId);
		loose = true;
		row.scrollLeft -= x;
		drag = { x: event.clientX, time: event.timeStamp, speed: x / Math.max(1, event.timeStamp - drag.time), moved: true };
	}

	function letGo(event: PointerEvent) {
		if (caught >= 0) {
			if (event.type === 'pointerup') glideTo(nearest(row.scrollLeft)); // They only tapped it.
			else carryOn(); // The browser is scrolling something: either the row or the page.
		}
		if (!drag) return;
		const { moved, speed, time } = drag;
		drag = undefined;
		if (moved) {
			// Carry on at the speed of their hand, unless they'd already stopped.
			const further = event.timeStamp - time < 100 ? speed * weight : 0;
			glideTo(nearest(row.scrollLeft - further));
		} else {
			// They pressed a picture, so bring it to the middle.
			const pressed = event.type === 'pointerup' ? [...row.children].findIndex((card) => card.contains(event.target as Node)) : -1;
			glideTo(pressed < 0 ? nearest(row.scrollLeft) : pressed);
		}
	}
</script>

<!-- They might move off the row before they let go, so listen everywhere. -->
<svelte:window onpointerup={letGo} onpointercancel={letGo} />

<div class="tfe-momentum">
	<!-- The arrow keys move it, so Tab needs to reach it. It's still a list, and the buttons do the same job. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<ul
		bind:this={row}
		class={['tfe-momentum-row', { 'tfe-momentum-loose': loose }]}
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
			<li aria-current={i === index}>
				<figure>
					<img src={photo.src} alt={photo.alt} draggable="false" />
					{#if photo.title || photo.text}
						<figcaption>
							{#if photo.title}<strong>{photo.title}</strong>{/if}
							{#if photo.text}<span>{photo.text}</span>{/if}
						</figcaption>
					{/if}
				</figure>
			</li>
		{/each}
	</ul>

	{#if photos.length > 1}
		<div class="tfe-momentum-buttons">
			<button type="button" aria-disabled={index <= 0} onclick={() => index > 0 && index--}>Previous</button>
			<p role="status"><span class="tfe-momentum-hidden">{photos[index]?.title ?? photos[index]?.alt}.</span> {index + 1} of {photos.length}</p>
			<button type="button" aria-disabled={index >= photos.length - 1} onclick={() => index < photos.length - 1 && index++}>Next</button>
		</div>
	{/if}
</div>

<style>
	.tfe-momentum {
		position: relative;
		container-type: inline-size; /* So 100cqi is as wide as the slider's own space. */
		width: 100%;
	}

	.tfe-momentum-row {
		--width: min(18rem, 64cqi); /* How wide each picture is. */
		position: relative; /* So the pictures measure their places from here. */
		display: flex;
		gap: 1rem;
		margin: 0;
		padding: 1.5rem calc(50% - var(--width) / 2); /* Room for the first and last to reach the middle. */
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
		list-style: none;
		cursor: grab;
		user-select: none;
		-webkit-user-select: none;
	}
	.tfe-momentum-row::-webkit-scrollbar {
		display: none;
	}
	.tfe-momentum-loose {
		scroll-snap-type: none;
	}
	.tfe-momentum-row:active {
		cursor: grabbing;
	}

	li {
		flex: none;
		width: var(--width);
		margin: 0;
		scroll-snap-align: center;
	}

	figure {
		margin: 0;
	}
	img {
		display: block;
		width: 100%;
		aspect-ratio: 4 / 5;
		object-fit: cover;
	}
	figcaption {
		padding-top: 0.9rem;
		overflow-wrap: anywhere;
	}
	strong,
	figcaption span {
		display: block;
	}
	strong {
		font-size: 1.25em;
	}

	.tfe-momentum-buttons {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 0.5rem;
	}
	.tfe-momentum-buttons p {
		min-width: 4rem;
		margin: 0;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	/* Only for screen readers. */
	.tfe-momentum-hidden {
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
	.tfe-momentum-row:focus-visible,
	button:focus-visible {
		outline: 3px solid;
		outline-offset: -3px;
	}

	/* The further a picture is from the middle, the more it turns away. The browser works that out from
	   where it is in the row. In browsers that can't yet, the pictures stay flat. */
	@supports (view-timeline: --card inline) {
		@media (prefers-reduced-motion: no-preference) {
			li {
				view-timeline: --card inline;
			}
			figure {
				animation: tfe-momentum-turn linear both;
				animation-timeline: --card;
			}
		}
	}
	@keyframes tfe-momentum-turn {
		from {
			transform-origin: left; /* Like a door, hinged on the side nearest the middle. */
			transform: perspective(50rem) rotateY(-50deg) scale(0.8);
		}
		50% {
			transform: perspective(50rem);
		}
		to {
			transform-origin: right;
			transform: perspective(50rem) rotateY(50deg) scale(0.8);
		}
	}

	/* The buttons need JavaScript. Scrolling doesn't. */
	@media (scripting: none) {
		.tfe-momentum-buttons {
			display: none;
		}
	}
</style>
