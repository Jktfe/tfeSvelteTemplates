<!--
  CinematicPreloader — an old film countdown, 3, 2, 1, and then the curtain
  lifts on your page. A click or any key skips it.

  It's an opening, not a loading bar: your page is there underneath from the start.
  CSS runs the whole thing, so the curtain always lifts, even if JavaScript fails.

  Screen readers go straight to your page. So do people who prefer less motion.

  No dependencies beyond Svelte 5.
  Start with <CinematicPreloader>your page</CinematicPreloader>.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface CinematicPreloaderProps {
		/** Your page. */
		children: Snippet;
		/** How long the countdown lasts, in milliseconds. */
		duration?: number;
		/** Colour of the curtain. The numbers are white, so pick a dark one. */
		color?: string;
	}
</script>

<script lang="ts">
	import { fly } from 'svelte/transition';

	let { children, duration = 2400, color = '#18181b' }: CinematicPreloaderProps = $props();

	let curtain = $state<HTMLElement>();
	let skipped = $state(false);
	let lifted = $state(false);

	/** Any key skips the countdown. Enter and Space mustn't also press a button you can't see. */
	function onkey(event: KeyboardEvent) {
		// No animation means no curtain in the way, as for people who prefer less motion.
		if (!curtain?.getAnimations().length) return;
		if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
		if (event.type === 'keydown' && !event.repeat) skipped = true;
	}
</script>

<svelte:window onkeydown={onkey} onkeyup={onkey} />

{@render children()}

{#if !skipped && !lifted}
	<div
		bind:this={curtain}
		class="curtain"
		aria-hidden="true"
		role="presentation"
		style:--color={color}
		style:--duration="{duration}ms"
		onclick={() => (skipped = true)}
		onanimationend={(event) => event.target === event.currentTarget && (lifted = true)}
		out:fly={{ y: '-100%', opacity: 1, duration: lifted ? 0 : 500 }}
	>
		<div class="film">
			<span>3</span>
			<span>2</span>
			<span>1</span>
		</div>
	</div>
{/if}

<style>
	/* Tells the browser that --sweep is an angle, so it can animate it. */
	@property --sweep {
		syntax: '<angle>';
		inherits: false;
		initial-value: 0deg;
	}

	.curtain {
		position: fixed;
		inset: 0;
		z-index: 9999;
		container-type: size; /* So the ring and numbers can be sized to fit the curtain. */
		overflow: hidden;
		background: var(--color);
		color: white;
		cursor: pointer;

		/* Its normal place is off the top of the screen. Only the animation holds it down,
		   so if animations are switched off, your page isn't covered. */
		translate: 0 -100%;
		animation: lift 0.9s var(--duration) cubic-bezier(0.76, 0, 0.24, 1) both;
	}

	@keyframes lift {
		from {
			translate: 0;
		}
	}

	/* The cross-hairs, and a hand that sweeps round once for each number. */
	.film {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		background:
			linear-gradient(rgb(255 255 255 / 0.25) 0 0) center / 100% 2px no-repeat,
			linear-gradient(rgb(255 255 255 / 0.25) 0 0) center / 2px 100% no-repeat,
			conic-gradient(rgb(255 255 255 / 0.14) var(--sweep), transparent 0);
		animation: sweep calc(var(--duration) / 3) linear 3;
	}

	@keyframes sweep {
		to {
			--sweep: 360deg;
		}
	}

	/* Two rings around the number. */
	.film::before {
		content: '';
		grid-area: 1 / 1;
		width: 80cqmin;
		aspect-ratio: 1;
		border: 3px double rgb(255 255 255 / 0.6);
		border-radius: 50%;
		outline: 3px solid rgb(255 255 255 / 0.6);
		outline-offset: -5cqmin;
	}

	span {
		grid-area: 1 / 1;
		font: 700 45cqmin / 1 Georgia, serif;
		opacity: 0;
		animation: show calc(var(--duration) / 3) step-end;
	}

	span:nth-of-type(2) {
		animation-delay: calc(var(--duration) / 3);
	}

	span:nth-of-type(3) {
		animation-delay: calc(var(--duration) / 3 * 2);
		animation-fill-mode: forwards; /* The 1 stays up as the curtain lifts. */
	}

	@keyframes show {
		from,
		to {
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.curtain {
			display: none;
		}
	}

	@media print {
		.curtain {
			display: none;
		}
	}
</style>
