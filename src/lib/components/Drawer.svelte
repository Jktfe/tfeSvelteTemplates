<!--
  ============================================================
  Drawer
  ============================================================

  WHAT
  A panel that slides in from any edge of the screen, over the page.

  WHY
  For menus, filters, forms and phone-style bottom sheets: things you
  open, use and put away without leaving the page.

  FEATURES
  - Slides in from the left, right, top or bottom, and slides back out
  - Keeps what's inside when it shuts, so nobody loses what they typed
  - Any size, in pixels or a CSS length such as '70vh'
  - `persistent` makes people choose a button instead of dismissing it
  - Light and dark themes

  ACCESSIBILITY
  - A native <dialog>, so the browser moves focus in, keeps it off the
    page behind, closes on Esc and puts focus back afterwards
  - Fades instead of sliding when reduced motion is on

  DEPENDENCIES
  None.

  USAGE
  <Drawer bind:open ariaLabel="Filters">
    <h2>Filters</h2>
  </Drawer>

  PROPS
  | Prop           | Type                                   | Default   |
  |----------------|----------------------------------------|-----------|
  | open           | boolean (bindable)                     | false     |
  | position       | 'left' \| 'right' \| 'top' \| 'bottom' | 'right'   |
  | size           | number \| string                       | 320px     |
  | persistent     | boolean                                | false     |
  | ariaLabel      | string                                 | 'Drawer'  |
  | ariaLabelledBy | string                                 | undefined |
  | onClose        | () => void                             | undefined |
  | children       | Snippet                                | undefined |
  | class          | string                                 | ''        |
  ============================================================
-->

<script module lang="ts">
	export type DrawerPosition = 'left' | 'right' | 'top' | 'bottom';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		open?: boolean;
		position?: DrawerPosition;
		size?: number | string;
		persistent?: boolean;
		ariaLabel?: string;
		ariaLabelledBy?: string;
		onClose?: () => void;
		children?: Snippet;
		class?: string;
	}

	let {
		open = $bindable(false),
		position = 'right',
		size = 320,
		persistent = false,
		ariaLabel = 'Drawer',
		ariaLabelledBy,
		onClose,
		children,
		class: extraClass = ''
	}: Props = $props();

	let dialogEl: HTMLDialogElement;
	let wasOpen = false;
	let pressStartedOutside = false;

	// The content arrives the first time it opens, and then stays. So one stray tap outside doesn't lose what someone typed.
	let hasOpened = $state(false);

	// showModal() gives us the focus handling, Esc and the backdrop for free.
	$effect(() => {
		if (open) {
			wasOpen = true;
			hasOpened = true;
			if (!dialogEl.open) dialogEl.showModal();
		} else if (wasOpen) {
			wasOpen = false;
			dialogEl.close();
			onClose?.();
		}
	});

	// Esc arrives as a "cancel" event. A file picker inside the drawer sends
	// one too, so check that this one is ours.
	function handleCancel(event: Event) {
		if (event.target !== dialogEl) return;
		event.preventDefault();
		if (!persistent) open = false;
	}

	// The dimmed backdrop belongs to the dialog, so compare positions to tell
	// a click on it from a click on the drawer's own padding.
	function isOutside(event: MouseEvent) {
		if (event.target !== dialogEl) return false;
		const box = dialogEl.getBoundingClientRect();
		return (
			event.clientX < box.left ||
			event.clientX > box.right ||
			event.clientY < box.top ||
			event.clientY > box.bottom
		);
	}

	/** Opening puts the keyboard on a button in here, and a held Enter would press that too: open, shut, open, shut.
	    So a held Enter doesn't carry on into here, or out of here. */
	let enterBeganInside = false;

	function ignoreHeldEnter(event: KeyboardEvent) {
		if (event.key !== 'Enter') return;
		const inside = event.composedPath().includes(dialogEl);
		if (!event.repeat) enterBeganInside = inside;
		else if (inside !== enterBeganInside) event.preventDefault();
	}
</script>

<svelte:window onkeydown={ignoreHeldEnter} />

<!-- A click only counts as outside if it starts and ends there, so selecting
     text and letting go beyond the edge doesn't close the drawer. -->
<dialog
	bind:this={dialogEl}
	class="drawer drawer-{position} {extraClass}"
	style:--drawer-size={typeof size === 'number' ? `${size}px` : size}
	aria-label={ariaLabelledBy ? undefined : ariaLabel}
	aria-labelledby={ariaLabelledBy}
	closedby={persistent ? 'none' : 'closerequest'}
	inert={!open}
	oncancel={handleCancel}
	onclose={() => (open = dialogEl.open)}
	onpointerdown={(event) => (pressStartedOutside = isOutside(event))}
	onclick={(event) => {
		if (!persistent && pressStartedOutside && isOutside(event)) open = false;
	}}
>
	{#if open || hasOpened}
		{@render children?.()}
	{/if}
</dialog>

<style>
	/* Hold the page still while a drawer is open. */
	:global(html:has(.drawer[open])) {
		overflow: hidden;
	}

	.drawer {
		color-scheme: light dark;
		--drawer-bg: light-dark(#ffffff, #18191c);
		--drawer-fg: light-dark(#111827, #f6f5f1);
		--drawer-edge: light-dark(rgb(0 0 0 / 0.05), rgb(255 255 255 / 0.12));

		position: fixed;
		box-sizing: border-box;
		margin: 0;
		padding: 0;
		border: 0;
		overflow: auto;
		overscroll-behavior: contain;
		background: var(--drawer-bg);
		color: var(--drawer-fg);
		box-shadow:
			0 25px 50px -12px rgb(0 0 0 / 0.25),
			0 0 0 1px var(--drawer-edge);

		/* Closed: waiting just off the screen. */
		translate: var(--off-screen);
		transition:
			translate 280ms cubic-bezier(0.32, 0.72, 0, 1),
			opacity 180ms ease-out;
	}

	:global([data-theme='light']) .drawer {
		color-scheme: light;
	}
	:global([data-theme='dark']) .drawer {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .drawer {
		color-scheme: light;
	}

	.drawer-left,
	.drawer-right {
		width: var(--drawer-size);
		max-width: 90vw;
		height: 100vh;
		height: 100dvh;
		max-height: none;
	}
	.drawer-top,
	.drawer-bottom {
		width: 100%;
		max-width: none;
		height: var(--drawer-size);
		max-height: 90vh;
	}
	.drawer-left {
		inset: 0 auto 0 0;
		--off-screen: -100% 0;
	}
	.drawer-right {
		inset: 0 0 0 auto;
		--off-screen: 100% 0;
	}
	.drawer-top {
		inset: 0 0 auto;
		--off-screen: 0 -100%;
	}
	.drawer-bottom {
		inset: auto 0 0;
		--off-screen: 0 100%;
	}

	.drawer[open] {
		translate: none;
	}

	.drawer::backdrop {
		background: rgb(15 23 42 / 0.5);
		opacity: 0;
		transition: opacity 200ms ease-out;
	}
	.drawer[open]::backdrop {
		opacity: 1;
	}

	/* Sliding away needs the browser to keep a closing dialog on top of the
	   page, which is what `overlay` does. Without it, the drawer just closes. */
	@supports (overlay: auto) {
		.drawer,
		.drawer::backdrop {
			transition-property: translate, opacity, display, overlay;
			transition-behavior: allow-discrete;
			transition-duration: 280ms;
		}
	}

	/* Where the slide and the fade begin when it opens. */
	@starting-style {
		.drawer[open] {
			translate: var(--off-screen);
		}
		.drawer[open]::backdrop {
			opacity: 0;
		}
	}

	/* Reduced motion: fade in place instead of sliding. */
	@media (prefers-reduced-motion: reduce) {
		.drawer {
			translate: none;
			opacity: 0;
		}
		.drawer[open] {
			opacity: 1;
		}
		@starting-style {
			.drawer[open] {
				translate: none;
				opacity: 0;
			}
		}
	}
</style>
