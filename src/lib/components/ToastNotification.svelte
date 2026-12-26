<!--
  ToastNotification — small messages in the corner of the screen, such as "Saved".

  Put it on your page once, in your root layout. Then send a message from anywhere:

    <script lang="ts">
      import ToastNotification, { toast } from '#lib/components/ToastNotification.svelte';
    </script>

    <ToastNotification />
    <button onclick={() => toast('Saved', { kind: 'success' })}>Save</button>

  They wait while someone's reading them. Errors, and anything with a button, stay until they're closed.
  No dependencies beyond Svelte 5. ToastNotification.md has the rest.
-->
<script lang="ts" module>
	import { untrack } from 'svelte';

	export interface ToastOptions {
		/** Its colour and icon. An error also interrupts a screen reader. */
		kind?: 'info' | 'success' | 'warning' | 'error';
		/** A button, such as Undo. */
		action?: { label: string; onclick: () => void };
		/** How long it stays: 5, or more if there's a lot to read. 0 means until somebody closes it. */
		seconds?: number;
	}

	export interface ToastNotificationProps {
		position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
	}

	interface Toast extends ToastOptions {
		id: number;
		message: string;
		remove: () => void;
	}

	let toasts = $state.raw<Toast[]>([]);
	let sent = 0;

	/** Shows a message. It gives you back a function that takes it away. */
	export function toast(message: string, { kind = 'info', action, seconds }: ToastOptions = {}) {
		seconds ??= kind === 'error' || action ? 0 : Math.max(5, message.length / 12);
		const id = sent++;
		const remove = () => {
			toasts = toasts.filter((other) => other.id !== id);
		};
		// Everybody shares one server, so a message sent there would be shown to all of them.
		if (typeof document !== 'undefined') {
			// untrack, so you can send one from inside an $effect.
			untrack(() => (toasts = [...toasts, { id, message, kind, action, seconds, remove }]));
		}
		return remove;
	}
</script>

<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { flip } from 'svelte/animate';
	import { prefersReducedMotion } from 'svelte/motion';

	let { position = 'top-right' }: ToastNotificationProps = $props();

	let home: HTMLElement;
	let box: HTMLElement;

	/** The messages on the page. A new one may have to wait a moment to get here. */
	let ready = $state.raw<Toast[]>([]);
	let showAll = $state(false);

	// Two that wait for you, and two that leave by themselves. So neither kind can keep the other off the screen.
	// Errors go last, as the first ones are folded away when there are too many.
	const waiting = $derived(ready.filter((toast) => !toast.seconds).sort((a, b) => +(a.kind === 'error') - +(b.kind === 'error')));
	const folded = $derived(showAll ? 0 : Math.max(0, waiting.length - 2));
	const shown = $derived([...waiting.slice(folded), ...ready.filter((toast) => toast.seconds).slice(0, 2)]);

	$effect(() => {
		const latest = toasts;
		if (latest.length) moveToTop();
		const timer = setTimeout(() => {
			ready = latest;
			if (waiting.length <= 2) showAll = false;
		}, settled - performance.now());
		return () => clearTimeout(timer);
	});

	/** Screen readers only read out what's added to a box they already know. So after a move, give them a moment. */
	let settled = 0;

	/** An open dialog covers everything outside it, and switches it off. So we move into the dialog. */
	function moveToTop() {
		if (!box.showPopover) return; // An older browser.
		// The dialog on top covers the whole screen, so it's the one in the corner.
		const place = document.elementFromPoint(1, 1)?.closest('dialog:modal') ?? home;
		if (box.parentElement === place) return;
		place.append(box);
		box.showPopover();
		watcher?.disconnect();
		if (place !== home) watcher?.observe(document, { childList: true, subtree: true });
		settled = performance.now() + 100;
	}

	/** If the page removes the dialog we're in, we have to get out again. */
	let watcher: MutationObserver | undefined;

	onMount(() => {
		watcher = new MutationObserver(() => box.isConnected || moveToTop());
		box.showPopover?.();
		away = document.hidden;
		return () => {
			watcher?.disconnect();
			box.parentElement?.removeChild(box); // It may be in somebody's dialog.
		};
	});

	const moveIfNeeded = () => ready.length && moveToTop();

	let pointing = $state(false);
	let focused = $state(false);
	let away = $state(false);

	/** Takes a message away when its time's up. Time stands still while someone's reading, or looking at another tab. */
	const clock = (toast: Toast) => (element: HTMLElement) => {
		if (!toast.seconds) return;
		// An animation of nothing is a timer that can pause. CSS on your page can't change it.
		const length = toast.seconds * 1000;
		const timer = element.animate(null, length);
		timer.onfinish = toast.remove;
		$effect(() => {
			if (pointing || focused || away) return timer.pause();
			// It mustn't vanish the moment they look away, so there are always 2 seconds left.
			timer.currentTime = Math.min(Number(timer.currentTime), Math.max(0, length - 2000));
			timer.play();
		});
		return () => timer.cancel();
	};

	// When the message with the keyboard on it goes, move to the next one, or back to where they were.
	let cameFrom: HTMLElement | null = null;
	$effect.pre(() => {
		if (!shown.length) pointing = false;
		if (!box?.contains(document.activeElement)) return;
		tick().then(() => {
			if (document.activeElement === document.body) (box.querySelector<HTMLElement>('.tfe-toast-close') ?? cameFrom)?.focus();
			focused = box.contains(document.activeElement);
		});
	});

	/** That moves the keyboard, so holding Enter would press whatever comes next. */
	let enterBeganInside = false;
	function ignoreHeldEnter(event: KeyboardEvent) {
		if (event.key !== 'Enter') return;
		const inside = event.composedPath().includes(box);
		if (!event.repeat) enterBeganInside = inside;
		else if (inside || enterBeganInside) event.preventDefault();
	}

	/**
	 * Lots of dialogs shut when you press outside them. We're inside theirs, but not where they'd expect, so we keep our presses to ourselves.
	 * Svelte listens for onclick further up the page, where these no longer arrive. That's why our buttons use onclickcapture.
	 */
	function keepPresses(element: HTMLElement) {
		for (const type of ['pointerdown', 'mousedown', 'click']) {
			element.addEventListener(type, (event) => event.stopPropagation());
		}
	}

	const icons = {
		info: 'M12 11v6M12 7v.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
		success: 'm8 12 3 3 5-6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
		warning: 'M12 9v5M12 17v.01M12 3 2 20h20Z',
		error: 'm9 9 6 6M15 9l-6 6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z'
	};
</script>

<svelte:window onkeydown={ignoreHeldEnter} />
<svelte:document
	onfocusin={moveIfNeeded}
	ontogglecapture={moveIfNeeded}
	onclosecapture={moveToTop}
	onvisibilitychange={() => (away = document.hidden)}
/>

{#snippet list(toasts: Toast[])}
	{#each toasts as toast (toast.id)}
		<div class="toast-item {toast.kind}" animate:flip={{ duration: prefersReducedMotion.current ? 0 : 200 }} {@attach clock(toast)}>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[toast.kind ?? 'info']} /></svg>
			<div class="words">
				<p>{toast.message}</p>
				{#if toast.action}
					<button type="button" class="action" onclickcapture={() => (toast.action?.onclick(), toast.remove())}>{toast.action.label}</button>
				{/if}
			</div>
			<button type="button" class="tfe-toast-close" aria-label="Close" onclickcapture={toast.remove}>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
			</button>
		</div>
	{/each}
{/snippet}

<!-- This part stays where you put it. The box inside it is the part that moves. -->
<div bind:this={home} class="home">
	<div
		bind:this={box}
		class="toasts {position}"
		popover="manual"
		role="region"
		aria-label="Messages"
		{@attach keepPresses}
		onpointerenter={() => (pointing = true)}
		onpointerleave={() => (pointing = false)}
		onfocusin={(event) => {
			focused = true;
			const from = event.relatedTarget as HTMLElement | null;
			if (from && !box.contains(from)) cameFrom = from;
		}}
		onfocusout={(event) => (focused = box.contains(event.relatedTarget as Node | null))}
	>
		<!-- These two are always here, even when they're empty, so screen readers know to listen to them. -->
		<div role="alert" aria-atomic="false">{@render list(shown.filter((toast) => toast.kind === 'error'))}</div>
		<div role="status" aria-atomic="false">
			{@render list(shown.filter((toast) => toast.kind !== 'error'))}
			{#if folded}
				<button type="button" class="more" onclickcapture={() => (showAll = true)}>and {folded} more</button>
			{/if}
		</div>
	</div>
</div>

<style>
	/* Follows the page's light or dark theme, or the computer's if the page hasn't said. */
	.home {
		display: contents;
	}
	.toasts {
		color-scheme: light dark;
		--paper: light-dark(white, #1f2937);
		--ink: light-dark(#1a202c, #f3f4f6);
		position: fixed;
		z-index: 9999; /* For older browsers, which can't put it on top of everything. */
		inset: auto;
		box-sizing: border-box;
		width: min(26rem, 100% - 2 * var(--toast-gap, 1rem) + 1rem);
		max-height: calc(100% - 2 * var(--toast-gap, 1rem) + 1rem);
		margin: -0.5rem; /* With the padding, this is room for shadows. */
		padding: 0.5rem;
		overflow: auto;
		border: 0;
		background: none;
		pointer-events: none; /* The gaps between messages mustn't stop anybody pressing the page. */
	}
	:global([data-theme='light']) .toasts {
		color-scheme: light;
	}
	:global([data-theme='dark']) .toasts {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .toasts {
		color-scheme: light;
	}

	.top-right,
	.top-left {
		top: var(--toast-gap, 1rem);
	}
	.bottom-right,
	.bottom-left {
		bottom: var(--toast-gap, 1rem);
	}
	.top-right,
	.bottom-right {
		right: var(--toast-gap, 1rem);
	}
	.top-left,
	.bottom-left {
		left: var(--toast-gap, 1rem);
	}

	.toast-item,
	.more {
		box-sizing: border-box;
		margin-bottom: 0.5rem;
		border: 1px solid light-dark(#0000001f, #ffffff2e);
		border-radius: 0.75rem;
		background: var(--paper);
		color: var(--ink);
		box-shadow: 0 0.25rem 0.75rem #0000001f;
		pointer-events: auto;
	}
	.toast-item {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.25rem 0.25rem 0.25rem 1rem;
		border-inline-start: 4px solid var(--kind);
	}

	.info {
		--kind: light-dark(#175dcc, #80b8ff);
	}
	.success {
		--kind: light-dark(#047857, #34d399);
	}
	.warning {
		--kind: light-dark(#92400e, #fbbf24);
	}
	.error {
		--kind: light-dark(#b91c1c, #fca5a5);
	}

	.words {
		display: flex;
		flex: 1;
		flex-wrap: wrap; /* On a phone, the button goes underneath. */
		align-items: center;
		min-width: 0;
	}
	p {
		flex: 1 1 10rem;
		min-width: 0;
		margin: 0;
		padding: 0.5rem 0;
		overflow-wrap: anywhere;
		font-size: 0.9375rem;
		line-height: 1.4;
	}

	svg {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: var(--kind);
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	button {
		min-width: 2.75rem; /* Big enough for a thumb. */
		min-height: 2.75rem;
		padding: 0 0.75rem;
		border: 0;
		border-radius: 0.5rem;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 0.9375rem;
		font-weight: 600;
		cursor: pointer;
	}
	.tfe-toast-close {
		display: grid;
		place-items: center;
		padding: 0;
	}
	.tfe-toast-close svg {
		stroke: currentColor;
	}
	.action {
		margin-inline-start: -0.75rem; /* So its words line up with the message above. */
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	button:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: -4px;
	}
	@media (hover: hover) {
		button:hover {
			background: light-dark(#f3f4f6, #374151);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.toast-item {
			animation: arrive 0.3s ease-out;
		}
	}
	@keyframes arrive {
		from {
			opacity: 0;
			scale: 0.9;
		}
	}
</style>
