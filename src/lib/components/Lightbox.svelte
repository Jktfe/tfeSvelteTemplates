<!--
  Lightbox — a gallery of pictures and videos that grow to fill the screen.

  Click one to open it. Then swipe, press the buttons or use the arrow keys to see
  the rest. On a phone, pinch to look closer, and pull down to close.

  No dependencies beyond Svelte 5.
  Start with:
    <Lightbox items={[{ id: 'beach', title: 'The beach', src: '/beach.jpg', alt: 'A sandy beach' }]} />
-->
<script lang="ts" module>
	export interface LightboxItem {
		id: string;
		title: string;
		/** Address of the picture or video. */
		src: string;
		/** What it shows, for people who cannot see it. */
		alt: string;
		caption?: string;
		type?: 'image' | 'video';
		/** A smaller copy for the gallery. Without one, the gallery uses the full picture. */
		small?: string;
		/** Videos only: address of a captions file (.vtt). */
		captions?: string;
	}
</script>

<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';

	let { items }: { items: LightboxItem[] } = $props();

	const uid = $props.id();

	let dialogEl: HTMLDialogElement;
	let gridEl: HTMLElement;
	let stripEl = $state<HTMLElement>();

	let open = $state(false);
	/** Whether someone has pinched to look closer. */
	let zoomed = $state(false);
	/** The picture that Next or Previous is sliding to. */
	let slidingTo = '';
	let slideCheck: ReturnType<typeof setTimeout>;
	// Remember the picture itself, not its position, because the list may change.
	let currentId = $state('');
	const index = $derived(items.findIndex((item) => item.id === currentId));
	const current = $derived(items[index]);

	const thumbnail = () => gridEl.querySelectorAll<HTMLElement>('.ml-media')[index];
	const picture = () => stripEl?.querySelectorAll<HTMLElement>('.ml-media')[index];

	async function openAt(i: number) {
		currentId = items[i].id;
		await morph(thumbnail, picture, async () => {
			open = true;
			await tick();
			dialogEl.showModal();
			dialogEl.scrollTop = dialogEl.scrollHeight; // Past the gap that a pull down shows.
			scrollToCurrent();
			// Wait until it can be drawn, unless it would have to be downloaded first.
			const from = thumbnail();
			const to = picture();
			if (from instanceof HTMLImageElement && from.complete && to instanceof HTMLImageElement) {
				await to.decode?.().catch(() => {});
			}
		});
	}

	async function close() {
		if (dialogEl.open) await morph(picture, thumbnail, putAway);
	}

	async function putAway() {
		dialogEl.close();
		// Go back to the picture they were looking at, not the first one they opened.
		thumbnail()?.closest('button')?.focus();
		open = false;
		await tick();
	}

	/** Moves along by one. After the last picture comes the first. */
	function step(by: 1 | -1) {
		const next = (index + by + items.length) % items.length;
		const isNeighbour = next === index + by;
		currentId = slidingTo = items[next].id;
		scrollToCurrent(isNeighbour ? 'smooth' : 'auto');
		checkSlide();
	}

	/** Safari sometimes ignores a slide that starts during another. If the row stops early, go straight there. */
	function checkSlide() {
		clearTimeout(slideCheck);
		slideCheck = setTimeout(() => slidingTo && scrollToCurrent(), 200);
	}

	function scrollToCurrent(behaviour: 'smooth' | 'auto' = 'auto') {
		if (!stripEl) return;
		stripEl.style.scrollBehavior = behaviour;
		stripEl.scrollLeft = index * stripEl.clientWidth;
	}

	/** After a swipe, work out which picture is showing. */
	function handleScroll() {
		if (!stripEl?.clientWidth) return;
		const showing = items[Math.round(stripEl.scrollLeft / stripEl.clientWidth)];
		if (slidingTo && showing?.id !== slidingTo) return checkSlide(); // Still on its way.
		slidingTo = '';
		if (showing) currentId = showing.id;
	}

	/** Pulling down scrolls the viewer off the screen. Once it has gone, close it. */
	function handlePull() {
		if (dialogEl.open && dialogEl.scrollTop < 2) putAway();
	}

	// While someone is zoomed in, a finger should look round the picture, and not swipe or close it.
	$effect(() => {
		const view = window.visualViewport;
		if (!open || !view) return;
		const check = () => (zoomed = view.scale > 1.01);
		check();
		view.addEventListener('resize', check);
		return () => view.removeEventListener('resize', check);
	});

	/** The big pictures that have arrived. Until then, the small copy stands in. */
	const arrived = new SvelteSet<string>();
	const isWaiting = ({ id, small }: LightboxItem) => !!small && !arrived.has(id);

	// Fetch the big picture being shown, and the ones on each side.
	$effect(() => {
		if (!open) return;
		for (const { id, src, small, type } of items.slice(Math.max(0, index - 1), index + 2)) {
			if (!small || type === 'video') continue;
			const big = new Image();
			big.onload = big.onerror = () => arrived.add(id);
			big.src = src;
		}
	});

	/** An empty picture, large, and the same shape as the small copy. It holds the space for the big one. */
	function blank(i: number) {
		const small = gridEl.querySelectorAll('.ml-media')[i] as HTMLImageElement;
		const [width, height] = small.naturalWidth ? [small.naturalWidth, small.naturalHeight] : [4, 3];
		const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 1000}" height="${height * 1000}"/>`;
		return `data:image/svg+xml,${encodeURIComponent(svg)}`;
	}

	const ids = $derived(items.map((item) => item.id).join());

	// When the list changes, stay on the same picture, or close if it has gone.
	// "untrack" stops this running when only the current picture changes, which
	// would tug the row into place in the middle of a swipe.
	$effect(() => {
		void ids;
		untrack(() => {
			if (current) scrollToCurrent();
			else if (open) close();
		});
	});

	/** A video should not carry on playing once you have moved past it. */
	$effect(() => {
		const showing = picture();
		for (const video of stripEl?.querySelectorAll('video') ?? []) {
			if (video !== showing) video.pause();
		}
	});

	/**
	 * Make one element appear to turn into another. The browser takes a picture
	 * before and after the change, and moves whatever has the same name in both.
	 */
	async function morph(
		from: () => HTMLElement | undefined,
		to: () => HTMLElement | undefined,
		change: () => Promise<void>
	) {
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!document.startViewTransition || reducedMotion) return change();

		const name = `lightbox-${uid}`;
		const start = from();
		let end: HTMLElement | undefined;
		if (start) start.style.viewTransitionName = name;

		const transition = document.startViewTransition(async () => {
			await change();
			if (start) start.style.viewTransitionName = '';
			end = to();
			if (end) end.style.viewTransitionName = name;
		});
		// Opening and closing quickly skips the animation, which is fine.
		transition.ready.catch(() => {});
		await transition.finished;
		if (end) end.style.viewTransitionName = '';
	}

	function handleKeydown(event: KeyboardEvent) {
		// A video uses the arrow keys itself, to skip through the film.
		if (items.length < 2 || event.target instanceof HTMLVideoElement) return;
		if (event.key === 'ArrowRight') step(1);
		else if (event.key === 'ArrowLeft') step(-1);
		else return;
		event.preventDefault();
	}

	/** Opening puts the keyboard on the ×, and a held Enter would press that too: open, shut, open, shut.
	    So a held Enter doesn't carry on into here, or out of here. */
	let enterBeganInside = false;

	function ignoreHeldEnter(event: KeyboardEvent) {
		if (event.key !== 'Enter') return;
		const inside = event.composedPath().includes(dialogEl);
		if (!event.repeat) enterBeganInside = inside;
		else if (inside !== enterBeganInside) event.preventDefault();
	}

	const isEmptySpace = (target: EventTarget | null) =>
		!(target as Element).closest('button, header, figcaption, .ml-media');
	let pressedEmptySpace = false;

	/** Clicking the empty space around the picture closes the viewer. */
	function handleClick(event: MouseEvent) {
		// Someone selecting a caption may let go in the empty space, so the press has to start there too.
		if (pressedEmptySpace && isEmptySpace(event.target)) close();
	}
</script>

<div class="media-lightbox" bind:this={gridEl}>
	{#each items as item, i (item.id)}
		<button type="button" class="ml-thumbnail" aria-haspopup="dialog" onclick={() => openAt(i)}>
			<span class="ml-frame">
				{#if item.type === 'video' && !item.small}
					<!-- "#t=0.1" asks for a frame just after the start, to use as the picture. -->
					<video
						class="ml-media"
						src="{item.src}#t=0.1"
						aria-label={item.alt}
						preload="metadata"
						muted
						playsinline
					></video>
				{:else}
					<img class="ml-media" src={item.small ?? item.src} alt={item.alt} loading="lazy" />
				{/if}
				{#if item.type === 'video'}
					<svg class="ml-play" viewBox="0 0 48 48" aria-hidden="true">
						<circle cx="24" cy="24" r="24" />
						<path d="M19 15l15 9-15 9z" />
					</svg>
				{/if}
			</span>
			<span class="ml-name">{item.title}</span>
		</button>
	{/each}
</div>

<svelte:window onkeydown={ignoreHeldEnter} />

<!-- The keyboard way to close is Esc, which the browser sends as "cancel". -->
<dialog
	class={['ml-viewer', { zoomed }]}
	aria-labelledby="{uid}-title"
	bind:this={dialogEl}
	oncancel={(event) => {
		event.preventDefault();
		close();
	}}
	onclose={() => (open = dialogEl.open)}
	onpointerdown={(event) => (pressedEmptySpace = isEmptySpace(event.target))}
	onclick={handleClick}
	onkeydown={handleKeydown}
	onscroll={handlePull}
>
	{#if open && current}
		<!-- On a phone, there's an empty screen above the pictures. Pulling down scrolls to it. -->
		<div class="ml-gap"></div>
		<div class="ml-stage">
			<header>
				<div aria-live="polite">
					<p>{index + 1} / {items.length}</p>
					<h2 id="{uid}-title">{current.title}</h2>
				</div>
				<button type="button" class="ml-control" aria-label="Close viewer" onclick={close}>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
				</button>
			</header>

			<!-- A row of full-width pictures. CSS makes a swipe stop neatly on each one. -->
			<div
				class="ml-strip"
				role="presentation"
				tabindex="-1"
				bind:this={stripEl}
				onscroll={handleScroll}
				onpointerdown={() => (slidingTo = '')}
				onwheel={() => (slidingTo = '')}
			>
				{#each items as item, i (item.id)}
					<figure inert={i !== index}>
						{#if item.type === 'video'}
							<!-- svelte-ignore a11y_media_has_caption -->
							<video
								class="ml-media"
								src={item.src}
								poster={item.small}
								aria-label={item.alt}
								preload="metadata"
								controls
								playsinline
							>
								{#if item.captions}<track kind="captions" src={item.captions} default />{/if}
							</video>
						{:else}
							<img
								class="ml-media"
								src={isWaiting(item) ? blank(i) : item.src}
								style:background={isWaiting(item) ? `url(${JSON.stringify(item.small)}) center / contain` : ''}
								alt={item.alt}
								loading={Math.abs(i - index) < 2 ? 'eager' : 'lazy'}
							/>
						{/if}
						{#if item.caption}<figcaption dir="auto">{item.caption}</figcaption>{/if}
					</figure>
				{/each}
			</div>

			{#if items.length > 1}
				<button
					type="button"
					class="ml-control ml-previous"
					aria-label="Previous item"
					onclick={() => step(-1)}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
				</button>
				<button
					type="button"
					class="ml-control ml-next"
					aria-label="Next item"
					onclick={() => step(1)}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
				</button>
			{/if}
		</div>
	{/if}
</dialog>

<style>
	/* Hold the page still while the viewer is open. */
	:global(html:has(.ml-viewer[open])) {
		overflow: hidden;
	}

	/* ---------- The gallery ---------- */

	.media-lightbox {
		color-scheme: light dark;
		--ml-text: light-dark(#111827, #f6f5f1);
		--ml-surface: light-dark(#ffffff, #202226);
		--ml-border: light-dark(#d9dde5, #3b3f46);
		--ml-focus: light-dark(#4338ca, #a5b4fc);
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(9rem, 100%), 1fr));
		gap: 0.75rem;
		width: 100%;
		color: var(--ml-text);
	}

	:global([data-theme='light']) .media-lightbox {
		color-scheme: light;
	}
	:global([data-theme='dark']) .media-lightbox {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .media-lightbox {
		color-scheme: light;
	}

	.ml-thumbnail {
		display: grid;
		gap: 0.5rem;
		align-content: start;
		padding: 0.5rem;
		border: 1px solid var(--ml-border);
		border-radius: 0.75rem;
		background: var(--ml-surface);
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: zoom-in;
	}

	.ml-thumbnail:focus-visible {
		outline: 3px solid var(--ml-focus);
		outline-offset: 2px;
	}

	.ml-frame {
		position: relative;
		display: block;
		overflow: hidden;
		border-radius: 0.4rem;
	}

	.ml-frame .ml-media {
		display: block;
		width: 100%;
		aspect-ratio: 4 / 3;
		object-fit: cover;
		transition: scale 300ms ease;
	}

	@media (hover: hover) {
		.ml-thumbnail:hover .ml-media {
			scale: 1.05;
		}
	}

	.ml-play {
		position: absolute;
		inset: 0;
		width: 3rem;
		margin: auto;
		fill: rgb(10 12 16 / 0.7);
	}
	.ml-play path {
		fill: #ffffff;
	}

	.ml-name {
		font-weight: 600;
	}

	/* ---------- The viewer: dark in both themes, so pictures stand out ---------- */

	.ml-viewer {
		width: 100%;
		max-width: none;
		height: 100vh;
		height: 100dvh;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		overflow: hidden auto;
		scroll-snap-type: y mandatory;
		scrollbar-width: none;
		background: none;
		color: #f6f5f1;
		color-scheme: dark;
	}

	.ml-stage {
		position: relative;
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		grid-template-columns: minmax(0, 1fr);
		height: 100%;
		background: #0b0d11;
		scroll-snap-align: start;
	}

	/* Only for fingers, so that a mouse wheel never closes it. */
	.ml-gap {
		display: none;
		height: 100%;
		scroll-snap-align: start;
	}
	@media (pointer: coarse) {
		.ml-gap {
			display: block;
		}
	}

	/* Now a finger moves round the zoomed picture. */
	.zoomed,
	.zoomed .ml-strip {
		overflow: hidden;
		overscroll-behavior: auto;
	}

	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.75rem 1rem;
	}

	/* With very large text, a long title scrolls instead of pushing the picture out. */
	header div {
		max-height: 24vh;
		overflow-y: auto;
	}

	header p,
	header h2 {
		margin: 0;
	}
	header p {
		color: #b6bac3;
		font-size: 0.85rem;
		font-variant-numeric: tabular-nums;
	}
	header h2 {
		font-size: 1.1rem;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}

	.ml-strip {
		direction: ltr; /* The row always runs left to right, like the buttons, even on a right-to-left page. */
		display: flex;
		overflow: auto hidden;
		scroll-snap-type: x mandatory;
		overscroll-behavior-x: contain; /* Swiping past the end shouldn't go Back a page. */
		scrollbar-width: none;
		outline: none;
	}

	figure {
		box-sizing: border-box;
		flex: 0 0 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		margin: 0;
		padding: 0 1rem 1rem;
		scroll-snap-align: center;
		scroll-snap-stop: always;
	}

	figure .ml-media {
		/* May shrink, so that the caption always fits. */
		min-height: 0;
		max-width: 100%;
		object-fit: contain;
		border-radius: 0.4rem;
	}

	figcaption {
		flex: none;
		max-width: min(60ch, 100%);
		max-height: 22vh;
		overflow-y: auto;
		color: #d5d8de;
		text-align: center;
	}

	.ml-control {
		display: grid;
		place-items: center;
		flex: none;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: rgb(45 49 58 / 0.85);
		color: inherit;
		cursor: pointer;
	}
	@media (hover: hover) {
		.ml-control:hover {
			background: rgb(75 80 92 / 0.95);
		}
	}
	.ml-control:focus-visible {
		outline: 3px solid #a5b4fc;
		outline-offset: 2px;
	}
	.ml-control svg {
		width: 22px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.ml-previous,
	.ml-next {
		position: absolute;
		top: calc(50% - 22px);
	}
	.ml-previous {
		left: 0.75rem;
	}
	.ml-next {
		right: 0.75rem;
	}

	/* ---------- Growing and shrinking ---------- */

	.ml-media {
		view-transition-class: ml-media;
	}
	:global(::view-transition-group(*.ml-media)) {
		animation-duration: 350ms;
		animation-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	/* The two pictures have different shapes, so crop them instead of stretching. */
	:global(::view-transition-old(*.ml-media)),
	:global(::view-transition-new(*.ml-media)) {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	/* Keep the first picture solid and fade the second in on top. Fading both
	   lets the page show through in Safari's engine. */
	:global(::view-transition-old(*.ml-media)) {
		animation: none;
	}
	:global(::view-transition-new(*.ml-media)) {
		animation: ml-appear 350ms;
		mix-blend-mode: normal;
	}
	@keyframes -global-ml-appear {
		from {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.ml-frame .ml-media {
			transition: none;
		}
		.ml-strip {
			scroll-behavior: auto !important; /* Pictures change without sliding. */
		}
	}
</style>
