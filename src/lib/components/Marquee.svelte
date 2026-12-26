<!--
  Marquee — loop a short row of logos, photos, quotes or headlines.
  Start with <Marquee><span>First</span><span>Second</span></Marquee>.
  Add draggable, and people can pull the row along or fling it.
  Copies are visual only. Keep the content presentational and avoid element IDs.
  With reduced motion or while browsing by keyboard, the original row scrolls like a normal list.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface MarqueeProps {
		children?: Snippet;
		pauseOnHover?: boolean;
		vertical?: boolean;
		/** Let people pull the row along with a mouse or a finger. */
		draggable?: boolean;
		repeat?: number;
		reverse?: boolean;
		duration?: number;
		label?: string;
		class?: string;
	}
</script>

<script lang="ts">
	let { children, pauseOnHover = true, vertical = false, draggable = false, repeat = 4,
		reverse = false, duration = 40, label = 'Scrolling content', class: className = '' }: MarqueeProps = $props();
	let paused = $state(false);
	let windowWidth = $state(0);
	let windowHeight = $state(0);
	let groupWidth = $state(0);
	let groupHeight = $state(0);
	const windowSize = $derived(vertical ? windowHeight : windowWidth);
	const groupSize = $derived(vertical ? groupHeight : groupWidth);
	const seconds = $derived(Number.isFinite(duration) ? Math.max(.5, duration) : 40);

	// One copy moves out while the others cover the viewport. Keep one spare at the seam.
	const copies = $derived(groupSize > 0
		? Math.max(2, Number.isFinite(repeat) ? Math.min(100, Math.floor(repeat)) : 4, Math.ceil(windowSize / groupSize) + 1)
		: 1);

	let track = $state<HTMLElement>();
	/** The finger or mouse button that's holding the row. */
	let holding = $state<number>();
	let dragged = false;
	let at = 0;
	let time = 0;
	/** How fast the hand is going, in pixels a millisecond. */
	let speed = 0;
	let coasting = 0;

	/** Moves the row by hand. CSS is already moving it, so this winds that same animation on or back. */
	function wind(pixels: number) {
		const animation = track?.getAnimations()[0];
		if (!animation || !groupSize) return false; // It's a still list now, which scrolls by itself.
		const lap = seconds * 1000;
		const now = Number(animation.currentTime) + (reverse ? pixels : -pixels) / groupSize * lap;
		animation.currentTime = (now % lap + lap) % lap;
		return true;
	}

	const place = (event: PointerEvent) => (vertical ? event.clientY : event.clientX);

	function grab(event: PointerEvent) {
		dragged = false;
		if (!draggable || holding !== undefined || event.button !== 0 || !wind(0)) return;
		cancelAnimationFrame(coasting);
		holding = event.pointerId;
		at = place(event);
		time = event.timeStamp;
		speed = 0;
	}

	function pull(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (event.pointerId !== holding) return;
		const moved = place(event) - at;
		if (!dragged && Math.abs(moved) < 5) return; // A click is never perfectly still.
		dragged = true;
		event.currentTarget.setPointerCapture(event.pointerId); // Keep hold, even outside the row. It also means a drag never opens a link.
		wind(moved);
		speed = moved / Math.max(1, event.timeStamp - time);
		at += moved;
		time = event.timeStamp;
	}

	function letGo(event: PointerEvent) {
		if (event.pointerId !== holding) return;
		holding = undefined;
		// Only a fling carries on. If the hand had stopped first, so does the row.
		if (event.type !== 'pointerup' || event.timeStamp - time > 80) return;
		speed = Math.max(-2, Math.min(2, speed));
		let before = performance.now();
		coasting = requestAnimationFrame(function coast(now) {
			const passed = Math.max(0, now - before);
			before = now;
			speed *= Math.exp(-passed / 250);
			if (Math.abs(speed) > .02 && wind(speed * passed)) coasting = requestAnimationFrame(coast);
		});
	}

	$effect(() => () => cancelAnimationFrame(coasting));
</script>

<!-- They might slip off the row before they let go, so listen everywhere. -->
<svelte:window onpointerup={letGo} onpointercancel={letGo} />

{#if children}
	<div class={['tfe-marquee', className]} data-vertical={vertical} data-hover={pauseOnHover} data-paused={paused}
		data-draggable={draggable} data-held={holding !== undefined}>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex  -->
		<div
			class="tfe-marquee-window"
			role="region"
			aria-label={label}
			tabindex="0"
			bind:clientWidth={windowWidth}
			bind:clientHeight={windowHeight}
			style:--duration={`${seconds}s`}
			style:--copies={copies}
			style:--direction={reverse ? 'reverse' : 'normal'}
			data-ready={copies > 1}
			data-still={paused}
			onpointerdown={grab}
			onpointermove={pull}
			ondragstart={(event) => draggable && event.preventDefault()}
		>
			<div class="tfe-marquee-track" dir="ltr" bind:this={track}>
				<div class="tfe-marquee-group" bind:clientWidth={groupWidth} bind:clientHeight={groupHeight}>
					{@render children()}
				</div>
				<!-- Inert copies fill the gap without duplicating keyboard stops or announcements. -->
				{#each { length: copies - 1 }}
					<div class="tfe-marquee-group tfe-marquee-copy" inert aria-hidden="true">{@render children()}</div>
				{/each}
			</div>
		</div>
		<button class="tfe-marquee-button" type="button" onclick={() => (paused = !paused)}>
			{paused ? 'Resume' : 'Pause'} motion
		</button>
	</div>
{/if}

<style>
	.tfe-marquee {
		--gap: 1rem;
		min-inline-size: 0;
	}

	.tfe-marquee-window {
		overflow: clip;
	}

	.tfe-marquee-track, .tfe-marquee-group {
		display: flex;
		inline-size: max-content;
	}

	.tfe-marquee-group {
		flex: none;
		align-items: center;
		gap: var(--gap);
		/* The trailing gap travels with the contents so that the seam is evenly spaced. */
		padding-inline-end: var(--gap);
	}

	.tfe-marquee-copy { pointer-events: none; }

	[data-vertical='true'] .tfe-marquee-window { block-size: var(--marquee-height, 12rem); }
	[data-vertical='true'] .tfe-marquee-track, [data-vertical='true'] .tfe-marquee-group {
		flex-direction: column;
		inline-size: 100%;
	}
	[data-vertical='true'] .tfe-marquee-group { padding: 0 0 var(--gap); }

	/* Slide along by exactly one copy, then start again. It looks the same, so nobody sees the join. */
	[data-ready='true'] .tfe-marquee-track { animation: slide-x var(--duration) linear infinite var(--direction); }
	[data-vertical='true'] [data-ready='true'] .tfe-marquee-track { animation-name: slide-y; }

	@keyframes slide-x { to { transform: translateX(calc(-100% / var(--copies))); } }
	@keyframes slide-y { to { transform: translateY(calc(-100% / var(--copies))); } }

	@media (prefers-reduced-motion: no-preference) {
		/* A finger can still scroll the page the other way. */
		[data-draggable='true'] .tfe-marquee-window { cursor: grab; touch-action: pan-y pinch-zoom; -webkit-user-select: none; user-select: none; }
		[data-draggable='true'][data-vertical='true'] .tfe-marquee-window { touch-action: pan-x pinch-zoom; }
		[data-draggable='true'][data-held='true'] .tfe-marquee-window { cursor: grabbing; }
		[data-held='true'] .tfe-marquee-track { animation-play-state: paused; }
	}

	@media (hover: hover) {
		[data-hover='true'] .tfe-marquee-window:hover .tfe-marquee-track { animation-play-state: paused; }
	}

	/* In reading mode, make every original item reachable by normal scrolling.
	   Only keyboard focus counts: a tap gives focus too, and would stop it for good. */
	.tfe-marquee .tfe-marquee-window:is([data-still='true'], :focus-visible, :has(:focus-visible)) { overflow: auto; cursor: auto; touch-action: auto; -webkit-user-select: auto; user-select: auto; }
	.tfe-marquee-window:is([data-still='true'], :focus-visible, :has(:focus-visible)) .tfe-marquee-track { animation: none; }
	.tfe-marquee-window:is([data-still='true'], :focus-visible, :has(:focus-visible)) .tfe-marquee-copy { display: none; }

	.tfe-marquee-button { color-scheme: light dark; }
	:global([data-theme='light']) .tfe-marquee-button { color-scheme: light; }
	:global([data-theme='dark']) .tfe-marquee-button { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .tfe-marquee-button { color-scheme: light; }

	.tfe-marquee-button {
		margin-block: .6rem .25rem;
		padding: .28rem .65rem;
		border: 1px solid currentColor;
		border-radius: 999px;
		background: var(--marquee-control-bg, light-dark(#fff, #202228));
		color: var(--marquee-control-fg, light-dark(#28303b, #eff4f9));
		font: inherit;
		font-size: .75rem;
		cursor: pointer;
	}

	/* Big enough for a thumb. */
	@media (pointer: coarse) {
		.tfe-marquee-button { min-block-size: 2.75rem; padding-inline: 1.1rem; }
	}

	.tfe-marquee-window:focus-visible, .tfe-marquee-button:focus-visible {
		outline: 2px solid var(--marquee-focus, currentColor);
		outline-offset: -2px;
	}

	/* Without JavaScript it can't move, so let people scroll it instead. */
	@media (scripting: none) {
		.tfe-marquee .tfe-marquee-window { overflow: auto; touch-action: auto; cursor: auto; }
		.tfe-marquee .tfe-marquee-button { display: none; }
	}

	@media (prefers-reduced-motion: reduce) {
		.tfe-marquee .tfe-marquee-window { overflow: auto; }
		.tfe-marquee .tfe-marquee-window .tfe-marquee-track { animation: none; }
		.tfe-marquee .tfe-marquee-copy, .tfe-marquee .tfe-marquee-button { display: none; }
	}
</style>
