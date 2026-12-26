<!--
  XrayText — words with a secret. A round X-ray drifts across them and shows what's
  underneath. Point at it to move the X-ray yourself, or press to see everything.

  With less motion, the X-ray waits in the middle. Screen readers read both.

  No dependencies beyond Svelte 5.
  Start with:
    <XrayText text="Just socks" revealText="28 cheeses" />
-->
<script lang="ts">
	export interface XrayTextProps {
		/** What everyone can see. */
		text: string;
		/** What the X-ray finds. */
		revealText: string;
	}

	let { text, revealText }: XrayTextProps = $props();

	/** Where someone is pointing. While it's empty, the X-ray drifts by itself. */
	let spot = $state<string>();
	let open = $state(false);
	let secret: HTMLElement;

	function follow(event: PointerEvent) {
		const box = secret.getBoundingClientRect();
		spot = `${event.clientX - box.left}px ${event.clientY - box.top}px`;
	}
</script>

<button
	type="button"
	class={['xray', { held: spot, open }]}
	aria-pressed={open}
	onclick={() => (open = !open)}
	onpointermove={follow}
	onpointerleave={() => (spot = undefined)}
>
	<span class="words">{text}</span>
	<!-- Longer secrets start further along, so a few of these together don't move in step. -->
	<span class="glow" style:--spot={spot} style:--start="{revealText.length * -0.9}s">
		<span class="words secret" bind:this={secret}>{revealText}</span>
	</span>
</button>

<style>
	/* Both sets of words share one space, so it's big enough for the longer one. */
	.xray {
		display: inline-grid;
		max-width: 100%;
		padding: 0;
		border: 0;
		border-radius: 0.25em;
		background: none;
		color: inherit;
		font: inherit;
		letter-spacing: inherit;
		cursor: crosshair;
		touch-action: pan-y pinch-zoom; /* A sideways swipe moves the X-ray. The page still scrolls and zooms. */
	}

	.xray.open {
		overflow: hidden;
	}

	.xray:focus-visible {
		outline: 3px solid;
		outline-offset: 3px;
	}

	.words,
	.glow {
		display: grid;
		grid-area: 1 / 1;
		min-width: 0;
	}

	.words {
		place-content: center;
		padding: 0.5em 0.75em;
		text-align: center;
		overflow-wrap: anywhere;
	}

	/* The glow goes round whatever shape is left after the secret is cut to a circle. */
	.glow {
		place-self: center;
		filter: drop-shadow(0 0 1px #67e8f9) drop-shadow(0 0 0.15em #06b6d4);
	}

	.secret {
		background: #082f49;
		color: #a5f3fc;
		box-shadow: 0 0 0 100vmax #082f49; /* Its box is only as big as the secret, so this carries the dark on past it. */
		clip-path: circle(var(--lens, 1.1em) at var(--spot, 50% 50%));
	}

	/* When it's open, the circle is big enough to show it all. */
	.open .glow {
		filter: none;
	}
	.open .secret {
		clip-path: circle(100vmax at var(--spot, 50% 50%));
	}

	@media (prefers-reduced-motion: no-preference) {
		.xray:not(.held, .open) .secret {
			animation: drift 3.5s ease-in-out var(--start) infinite alternate;
		}

		.open .secret {
			transition: clip-path 0.5s ease-out;
		}
	}

	/* From the first letter of the secret to the last, so there's always something to see. */
	@keyframes drift {
		from {
			clip-path: circle(var(--lens, 1.1em) at 1.3em 47%);
		}
		to {
			clip-path: circle(var(--lens, 1.1em) at calc(100% - 1.3em) 53%);
		}
	}
</style>
