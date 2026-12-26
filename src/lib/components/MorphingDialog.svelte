<!--
  MorphingDialog — press something, and it grows into a dialog. Close it, and it shrinks back.

  It's a real <dialog>, so the browser looks after the keyboard, Esc and the page behind.
  The browser draws the movement too. If it can't, or people have asked for less movement,
  the dialog opens at once.

  To change the width, set --dialog-width around it. Its speed and colours are in the CSS below.

  No dependencies beyond Svelte 5. MorphingDialog.md has a ready-made example.
-->
<script lang="ts" module>
	import { onMount, type Snippet } from 'svelte';

	export interface MorphingDialogProps {
		/** What screen readers call the dialog. */
		label: string;
		/** What people press. Put the props it's given onto a <button>. */
		trigger: Snippet<[MorphingDialogTrigger]>;
		/** What's in the dialog. */
		children: Snippet;
		/** Opens and closes it from your own code, with bind:open. */
		open?: boolean;
	}

	export interface MorphingDialogTrigger {
		commandfor: string;
		command: 'show-modal';
		'aria-haspopup': 'dialog';
		onclick: (event: MouseEvent) => void;
	}
</script>

<script lang="ts">
	let { label, trigger, children, open = $bindable(false) }: MorphingDialogProps = $props();

	const id = $props.id();
	let dialog: HTMLDialogElement;
	let pressedOutside = false;
	let enterBeganInside = false;

	// Somebody may have opened it before our JavaScript arrived.
	onMount(() => {
		if (dialog.open) open = true;
	});

	$effect(() => {
		if (open !== dialog.open) morph();
	});

	// The browser takes a picture before and after, then moves one into the other. It pairs up
	// whatever has the same name in both, so the button has the name in one, and the dialog in the other.
	function morph() {
		const lessMovement = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!document.startViewTransition || lessMovement) return openOrClose();

		const button = document.querySelector<HTMLElement>(`[commandfor="${id}"]`);
		const [from, to] = open ? [button, dialog] : [dialog, button];
		const name = (element: HTMLElement | null, name: string) => element?.style.setProperty('view-transition-name', name);

		name(from, `morph-${id}`);
		const movement = document.startViewTransition(() => {
			openOrClose();
			name(from, '');
			name(to, `morph-${id}`);
		});
		movement.ready.catch(() => {}); // Opening and closing quickly skips one, which is fine.
		movement.finished.then(() => name(to, ''));
	}

	function openOrClose() {
		if (!dialog?.isConnected) return; // It may have left the page by now.
		if (open) dialog.showModal();
		else dialog.close();
	}

	/** The browser can open and close it by itself. Once we're here, we do it instead, to add the movement. */
	function change(event: Event, to: boolean) {
		event.preventDefault();
		open = to;
	}

	/** Opening it puts the keyboard on the ×, so holding Enter would shut it, open it, shut it…
	    So a held Enter doesn't carry on into here, or out of here. */
	function ignoreHeldEnter(event: KeyboardEvent) {
		if (event.key !== 'Enter') return;
		const inside = event.composedPath().includes(dialog);
		if (!event.repeat) enterBeganInside = inside;
		else if (inside !== enterBeganInside) event.preventDefault();
	}
</script>

<svelte:window onkeydown={ignoreHeldEnter} />

{@render trigger({ commandfor: id, command: 'show-modal', 'aria-haspopup': 'dialog', onclick: (event) => change(event, true) })}

<!-- Everything inside is in .content, so a press on the dialog itself is really on the page behind.
     It has to start there too, or selecting some words and letting go outside would close it.
     A file picker inside sends a cancel event of its own, which is why we check whose it is. -->
<dialog
	{id}
	bind:this={dialog}
	class="morphing-dialog"
	aria-label={label}
	oncancel={(event) => event.target === dialog && change(event, false)}
	onclose={() => (open = dialog.open)}
	onpointerdown={(event) => (pressedOutside = event.target === dialog)}
	onclick={(event) => pressedOutside && event.target === dialog && change(event, false)}
>
	<div class="content">
		<button class="tfe-dialog-close" type="button" commandfor={id} command="close" aria-label="Close" onclick={(event) => change(event, false)}>
			<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M15 5L5 15M5 5l10 10" /></svg>
		</button>
		<div class="words">{@render children()}</div>
	</div>
</dialog>

<style>
	/* It follows the page's theme, or the computer's if the page hasn't got one. */
	.morphing-dialog { color-scheme: light dark; }
	:global([data-theme='light']) .morphing-dialog { color-scheme: light; }
	:global([data-theme='dark']) .morphing-dialog { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .morphing-dialog { color-scheme: light; }

	.morphing-dialog {
		box-sizing: border-box;
		width: min(var(--dialog-width, 35rem), 100vw - 2rem);
		max-width: none;
		max-height: calc(100vh - 4rem);
		max-height: calc(100dvh - 4rem); /* Leaves out a phone's address bar. */
		margin: auto;
		padding: 0;
		border: 1px solid light-dark(#0001, #fff3);
		border-radius: 1rem;
		overflow: auto;
		overscroll-behavior: contain;
		background: light-dark(#fff, #18191c);
		color: light-dark(#111827, #f6f5f1);
		font-size: 1rem; /* The button may be in big or centred words, but this isn't. */
		text-align: start;
		view-transition-class: morphing-dialog;
	}
	.morphing-dialog::backdrop { background: rgb(0 0 0 / 0.5); }

	/* Hold the page still while it's open. */
	:global(html:has(.morphing-dialog[open])) { overflow: hidden; }

	/* The button and the words share one square of a grid, so the button can stay in
	   the corner while long words scroll under it. */
	.content { display: grid; align-items: start; }
	.tfe-dialog-close, .words { grid-area: 1 / 1; }
	.words { min-width: 0; padding: 1.5rem; }
	.tfe-dialog-close {
		position: sticky;
		top: 0.75rem;
		z-index: 1;
		justify-self: end;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		margin: 0.75rem 0.75rem 0 0;
		padding: 0;
		border: 1px solid transparent; /* High-contrast mode draws this in. */
		border-radius: 50%;
		background: light-dark(#e7e8ea, #2e2f32);
		color: inherit;
		cursor: pointer;
	}
	.tfe-dialog-close:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
	svg { width: 1.25rem; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }

	/* The movement. The browser moves and resizes the group, and fades from one picture to the other inside it. */
	:global(::view-transition-group(*.morphing-dialog)),
	:global(::view-transition-old(*.morphing-dialog)),
	:global(::view-transition-new(*.morphing-dialog)) {
		animation-duration: 0.4s;
	}
	:global(::view-transition-image-pair(*.morphing-dialog)) { overflow: clip; border-radius: 0.75rem; }
	/* Fill the space without stretching the words. */
	:global(::view-transition-old(*.morphing-dialog)),
	:global(::view-transition-new(*.morphing-dialog)) {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: top;
	}
</style>
