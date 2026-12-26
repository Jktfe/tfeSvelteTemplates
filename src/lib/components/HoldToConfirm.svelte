<!--
  HoldToConfirm — a button you hold down to confirm, for things that can't be
  undone. Colour fills it as you hold. Let go early, and nothing happens.

  Not everyone can hold a button down, and screen readers can't. So a quick
  press asks for a second one instead: "Press again to confirm".

  Works with a mouse, a finger, or by holding Enter or Space.

  No dependencies beyond Svelte 5.
  Start with <HoldToConfirm label="Hold to delete" onConfirm={deleteIt} />.
-->
<script lang="ts" module>
	export interface HoldToConfirmProps {
		/** Runs once the button has been held for long enough, or pressed twice. */
		onConfirm: () => void;
		label?: string;
		/** Shown after a quick press. */
		againLabel?: string;
		/** Shown for a moment afterwards. */
		doneLabel?: string;
		/** How long to hold, in milliseconds. */
		duration?: number;
		/** The colour that fills the button. Its text turns white, so pick a dark one. */
		color?: string;
		disabled?: boolean;
	}

	/** A press shorter than this is a quick press, not a change of mind. */
	const QUICK = 300;
	/** Presses closer together than this are an accidental double-click. */
	const DOUBLE_CLICK = 500;
	/** How long "press again" is offered. */
	const OFFER = 5000;
</script>

<script lang="ts">
	let {
		onConfirm,
		label = 'Hold to confirm',
		againLabel = 'Press again to confirm',
		doneLabel = 'Done',
		duration = 1500,
		color = '#c81e1e',
		disabled = false
	}: HoldToConfirmProps = $props();

	let step = $state<'ready' | 'holding' | 'again' | 'done'>('ready');
	let button: HTMLButtonElement;
	let pressedAt = 0;
	let offeredAt = -Infinity;

	// Each step except "ready" lasts for a set time. Leaving a step early cancels its timer.
	// CSS only draws the hold. This timer decides when it's complete, so a page
	// that speeds up its animations can't make the button go off early.
	$effect(() => {
		if (step === 'ready') return;
		const timer =
			step === 'holding'
				? setTimeout(finish, duration)
				: setTimeout(cancel, step === 'again' ? OFFER : 2000);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		if (disabled && step !== 'done') cancel();
	});

	function finish() {
		step = 'done';
		offeredAt = -Infinity;
		onConfirm();
	}

	function cancel() {
		step = 'ready';
		offeredAt = -Infinity;
	}

	/** Anything unexpected during a hold stops it. Better to ask again than to go off by accident. */
	function interrupt() {
		if (step === 'holding') cancel();
	}

	/** Another mouse button joining in hides the moment the first one is let go. */
	function onmousedown(event: MouseEvent) {
		if (event.button !== 0) interrupt();
	}

	/** Stops the hold if the button itself is scrolled, but not for other scrolling boxes. */
	function onscroll(event: Event) {
		if ((event.target as Node).contains(button)) interrupt();
	}

	function press() {
		if (step === 'holding' || step === 'done') return;
		step = 'holding';
		pressedAt = performance.now();
	}

	function release() {
		if (step !== 'holding') return;
		if (performance.now() - pressedAt < QUICK) quickPress();
		else cancel();
	}

	function quickPress() {
		const sinceOffer = performance.now() - offeredAt;
		if (sinceOffer > DOUBLE_CLICK && sinceOffer < OFFER) return finish();
		step = 'again';
		offeredAt = performance.now();
	}

	function onpointerdown(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (event.button !== 0) return; // Ignore a right-click.
		// Let go of the finger, so that sliding off the button counts as leaving it.
		event.currentTarget.releasePointerCapture(event.pointerId);
		press();
	}

	const isPressKey = (event: KeyboardEvent) => event.key === 'Enter' || event.key === ' ';

	function onkeydown(event: KeyboardEvent) {
		if (!isPressKey(event)) return;
		event.preventDefault(); // Otherwise the browser sends a click as well.
		if (!event.repeat) press();
	}

	function onkeyup(event: KeyboardEvent) {
		if (!isPressKey(event)) return;
		event.preventDefault();
		release();
	}

	function onclick(event: MouseEvent) {
		// A click with no press behind it (detail 0) comes from a screen reader or voice control.
		if (event.detail === 0 && step !== 'done') quickPress();
	}
</script>

<svelte:window onblur={interrupt} onscrollcapture={onscroll} />

<button
	bind:this={button}
	class={['hold', step]}
	type="button"
	{disabled}
	style:--color={color}
	style:--duration="{duration}ms"
	{onpointerdown}
	onpointerup={release}
	onpointerleave={interrupt}
	onpointercancel={interrupt}
	onblur={interrupt}
	{onmousedown}
	oncontextmenu={(event) => step === 'holding' && event.preventDefault()}
	{onkeydown}
	{onkeyup}
	{onclick}
>
	<!-- All three labels share one space, so the button never changes size under your finger. -->
	<span class={{ shown: step === 'ready' || step === 'holding' }}>{label}</span>
	<span class={{ shown: step === 'again' }}>{againLabel}</span>
	<span class={{ shown: step === 'done' }}>
		<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
			<path d="m5 13 4 4L19 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" pathLength="1" />
		</svg>
		{doneLabel}
	</span>
	<span class="fill" aria-hidden="true">{step === 'done' ? '' : label}</span>
</button>
<span class="announcer" role="status">{step === 'again' ? againLabel : step === 'done' ? doneLabel : ''}</span>

<style>
	.hold {
		color-scheme: light dark;
		position: relative;
		display: inline-grid;
		place-items: center;
		padding: 0.75rem 1.5rem;
		overflow: hidden;
		border: 0;
		border-radius: 0.75rem;
		background: color-mix(in srgb, var(--color) 16%, light-dark(#ffffff, #111827));
		color: light-dark(#111827, #f9fafb);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
		touch-action: manipulation;
	}

	:global([data-theme='light']) .hold {
		color-scheme: light;
	}
	:global([data-theme='dark']) .hold {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .hold {
		color-scheme: light;
	}

	.hold:focus-visible {
		outline: 3px solid light-dark(#111827, #f9fafb);
		outline-offset: 3px;
	}

	.hold:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.hold > span {
		grid-area: 1 / 1;
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		visibility: hidden;
		/* Touches land on the button. If they landed on a label, hiding it would cancel them. */
		pointer-events: none;
	}

	.hold > .shown {
		visibility: visible;
	}

	.again {
		box-shadow: inset 0 0 0 2px var(--color);
	}

	/* A second copy of the button, in full colour, uncovered from the left. */
	.hold > .fill {
		grid-area: auto; /* So it covers the padding as well. */
		position: absolute;
		inset: 0;
		justify-content: center;
		visibility: visible;
		background: var(--color);
		color: white;
		clip-path: inset(0 100% 0 0);
		transition: clip-path 0.2s ease-out; /* Letting go empties it quickly. */
	}

	.holding > .fill {
		clip-path: inset(0);
		transition: clip-path var(--duration) linear;
	}

	.done > .fill {
		clip-path: inset(0);
	}

	.done > .shown {
		z-index: 1;
		color: white;
	}

	.announcer {
		position: fixed; /* Unlike "absolute", this can't make the page longer when the button is in a box that scrolls. */
		top: 0;
		left: 0;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	@media (prefers-reduced-motion: no-preference) {
		.hold {
			transition: scale 0.2s ease-out;
		}

		.holding {
			scale: 0.97;
		}

		path {
			stroke-dasharray: 1;
			stroke-dashoffset: 1;
		}

		.done path {
			stroke-dashoffset: 0;
			transition: stroke-dashoffset 0.3s 0.1s ease-out;
		}
	}
</style>
