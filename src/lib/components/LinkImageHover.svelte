<!--
  LinkImageHover — a link that shows a picture of where it leads.
  Hover over it, or Tab to it, and the picture springs up beside it.
  On a touch screen it's an ordinary link: one tap follows it.

  The browser does the hard parts:
  - popover lifts the picture above everything, so no parent can cut it off
  - CSS anchor positioning puts it above the link, or below if there's no room
  - loading="lazy" means the picture isn't downloaded until it's needed
  Older browsers show the picture above the link, or at the bottom of the screen.

  No dependencies beyond Svelte 5.
  Start with <LinkImageHover href="/tokyo" text="Tokyo" imageSrc="/tokyo.webp" />.
-->
<script lang="ts" module>
	export interface LinkImageHoverProps {
		/** Where the link goes. */
		href: string;
		/** The words of the link. */
		text: string;
		/** The picture to show. */
		imageSrc: string;
		/** What the picture shows, if it adds something the link's words don't say. */
		imageAlt?: string;
		/** Width and height of the picture, as any CSS length. */
		imageSize?: string;
		/** Use "_blank" to open the link in a new tab. */
		target?: string;
	}
</script>

<script lang="ts">
	let { href, text, imageSrc, imageAlt = '', imageSize = '176px', target }: LinkImageHoverProps = $props();

	const uid = $props.id();
	// Ties this picture to this link, however many are on the page.
	const anchor = `--link-preview-${uid}`;

	// The picture stays up while either one is true.
	let hovered = $state(false);
	let focused = $state(false);
	// Remembered by address, so a new picture gets a fresh chance to load.
	let brokenSrc = $state('');
	// False once the link has scrolled out of sight, even inside a box on the page.
	let inView = $state(true);
	// Hidden while the page scrolls, then placed afresh once it stops.
	let scrolling = $state(false);
	const open = $derived((hovered || focused) && inView && !scrolling && brokenSrc !== imageSrc);

	let scrollTimer: ReturnType<typeof setTimeout>;

	function waitForScroll() {
		scrolling = true;
		clearTimeout(scrollTimer);
		scrollTimer = setTimeout(() => (scrolling = false), 150);
	}

	function dismiss(event: KeyboardEvent) {
		if (event.key === 'Escape') hovered = focused = false;
	}

	function watchLink(link: HTMLElement) {
		const watcher = new IntersectionObserver(([entry]) => (inView = entry.isIntersecting));
		watcher.observe(link);
		return () => watcher.disconnect();
	}

	let preview: HTMLElement;
	// Older browsers have no popovers. There, the "open" class does the work alone.
	$effect(() => {
		preview.togglePopover?.(open);
	});
</script>

<!-- On the window, because Escape must work even when the link doesn't have focus.
     "capture" also notices scrolling inside a box on the page. -->
<svelte:window onkeydown={dismiss} onscrollcapture={waitForScroll} />

<!-- The picture is inside the link, so clicking it follows the link too. -->
<a
	{@attach watchLink}
	{href}
	{target}
	rel={target === '_blank' ? 'noopener' : undefined}
	class="link"
	aria-describedby={imageAlt ? `preview-${uid}` : undefined}
	style:anchor-name={anchor}
	onpointerenter={(event) => (hovered = event.pointerType !== 'touch')}
	onpointerleave={() => (hovered = false)}
	onfocus={(event) => (focused = event.currentTarget.matches(':focus-visible'))}
	onblur={() => (focused = false)}
>
	{text}<span
		bind:this={preview}
		id="preview-{uid}"
		class={['preview', { open }]}
		popover="manual"
		aria-hidden="true"
		style:position-anchor={anchor}
		style:--size={imageSize}
	>
		<img src={imageSrc} alt={imageAlt} loading="lazy" onerror={() => (brokenSrc = imageSrc)} />
	</span>
</a>

<style>
	.link {
		position: relative;
		color: inherit;
		/* Many sites remove underlines. This link keeps its own, so it looks like a link. */
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.preview {
		/* Browsers without popovers: sit above the link. */
		position: absolute;
		inset: auto auto 100% 50%;
		translate: -50%;
		box-sizing: content-box;
		width: min(var(--size), 100vw - 20px);
		margin: 0;
		border: 0;
		/* The gap is part of the preview, so the pointer can cross it to the picture. */
		padding: 10px;
		background: none;
		overflow: visible;

		visibility: hidden;
		opacity: 0;
	}

	.preview.open {
		visibility: visible;
		opacity: 1;
		/* A short wait, so pictures don't flash up as the pointer passes by. */
		transition: 120ms 120ms;
		transition-property: opacity, visibility;
	}

	img {
		color-scheme: light dark;
		box-sizing: border-box;
		display: block;
		width: 100%;
		aspect-ratio: 1;
		border: 4px solid light-dark(#fff, #374151);
		border-radius: 12px;
		/* Seen for a moment while the picture downloads. */
		background: light-dark(#e5e7eb, #1f2937);
		box-shadow: 0 12px 32px #0005;
		object-fit: cover;
		scale: 0.8;
		rotate: -5deg;
	}

	.open img {
		scale: 1;
		rotate: -2deg;
		/* Goes a little too far, then settles, like a spring. */
		transition: 350ms 120ms cubic-bezier(0.3, 1.7, 0.5, 1);
		transition-property: scale, rotate;
	}

	/* Fade out, if the browser can keep the picture in place while it fades. Others close it at once. */
	@supports (overlay: auto) {
		.preview:not(.open) {
			transition: 120ms allow-discrete;
			transition-property: opacity, visibility, display, overlay;
		}
	}

	/* Where the picture starts from each time it opens. */
	@starting-style {
		.preview.open {
			visibility: hidden;
			opacity: 0;
		}

		.open img {
			scale: 0.8;
			rotate: -5deg;
		}
	}

	/* Popovers but no anchor positioning: the bottom of the screen. */
	@supports selector(:popover-open) {
		.preview {
			position: fixed;
			inset: auto 0 1rem;
			translate: none;
			margin: 0 auto;
		}
	}

	/* Both: above the link, or below it if there's no room above. */
	@supports (position-area: top) {
		.preview {
			inset: auto;
			margin: 0;
			position-area: top;
			position-try-fallbacks: flip-block;
			/* There's always half a screen, less half the link, on one side. Never be taller. */
			width: min(var(--size), 100vw - 20px, 50dvh - anchor-size(height) / 2 - 20px);
		}
	}

	:global([data-theme='light']) img { color-scheme: light; }
	:global([data-theme='dark']) img { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) img { color-scheme: light; }

	@media (prefers-reduced-motion: reduce) {
		.preview.open,
		.preview:not(.open),
		.open img {
			transition-duration: 0s;
		}
	}
</style>
