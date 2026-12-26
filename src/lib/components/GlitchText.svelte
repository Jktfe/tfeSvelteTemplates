<!--
  GlitchText — words that jump like a worn-out video tape.
  The text is cut in two, the halves slip apart, and colour bleeds from the edges.
  It happens once each time the text scrolls into view. It happens for up to five seconds
  when you point at it, or at the link or button it's in, or press Tab to reach that.

  CSS does all the movement. The script only notices when the text is on screen.

  Screen readers get plain text. People who prefer less motion see it stay still.

  No dependencies beyond Svelte 5.
  Start with <GlitchText text="Please stand by" />.
-->
<script lang="ts" module>
	export interface GlitchTextProps {
		text: string;
		/** How far the halves slip, as a CSS length. Use em, so it grows with the text. */
		strength?: string;
		/** The two colours that bleed from the edges. Any CSS colours. */
		colors?: [string, string];
		/** Glitch again every few seconds, instead of only once. */
		loop?: boolean;
	}
</script>

<script lang="ts">
	let { text, strength = '0.06em', colors = ['#00e5ff', '#ff00c8'], loop = false }: GlitchTextProps = $props();

	let glitch: HTMLElement;
	let onScreen = $state(false);

	$effect(() => {
		const observer = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting));
		observer.observe(glitch);
		return () => observer.disconnect();
	});
</script>

<span
	bind:this={glitch}
	class={['glitch', { 'on-screen': onScreen, loop }]}
	data-text={text}
	style:--strength={strength}
	style:--color-1={colors[0]}
	style:--color-2={colors[1]}
>
	<span class="top">{text}</span>
</span>

<style>
	.glitch {
		/* The keyframes below set --cut and --slip. The rest of the time they have no
		   value, so CSS skips every line that needs them, and this is ordinary text. */
		--on: 1;
		--line: calc(var(--cut) * var(--on));
		--shift: calc(var(--slip) * var(--on));
		position: relative;
		display: inline-block;
		max-width: 100%;
		overflow-wrap: anywhere; /* Breaks a word only if it can't fit on a line of its own. */
		text-decoration: inherit; /* Keeps the underline when it's inside a link. */
	}

	.top,
	.glitch::after {
		display: block;
		text-decoration: inherit;
		text-shadow:
			var(--shift) 0 var(--color-1),
			calc(var(--shift) * -1) 0 var(--color-2);
	}

	/* The -1em leaves room around the edges for tall letters and the colours. */
	.top {
		clip-path: inset(-1em -1em calc(100% - var(--line)));
		translate: var(--shift);
	}

	/* The bottom half is a second copy, hidden at rest by cutting it all away.
	   The / '' stops screen readers saying it again. */
	.glitch::after {
		content: attr(data-text) / '';
		position: absolute;
		inset: 0;
		clip-path: inset(var(--line, 200%) -1em -1em);
		translate: calc(var(--shift) * -1);
		pointer-events: none;
	}

	/* Older browsers can't read the / '' above, so they have no bottom half. They keep still. */
	@supports (content: 'a' / '') {
		@media (prefers-reduced-motion: no-preference) {
			.on-screen {
				/* steps(1) jumps from one keyframe to the next, with nothing in between. */
				animation: glitch 1s steps(1);
			}

			/* Waits for the first glitch to finish, then glitches again every four seconds. */
			.loop.on-screen {
				animation:
					glitch 1s steps(1),
					glitch-again 4s 1s steps(1) infinite;
			}

			/* Glitches every second, and stops after five, so the words can be read. */
			:global(:is(a, button):focus-visible) .on-screen:not(.loop) {
				animation:
					glitch 1s steps(1) infinite,
					stop 5s steps(1) forwards;
			}
		}

		/* Only for a mouse. On a touch screen, a tap would leave it glitching. */
		@media (prefers-reduced-motion: no-preference) and (hover: hover) {
			.on-screen:not(.loop):hover,
			:global(:is(a, button):hover) .on-screen:not(.loop) {
				animation:
					glitch 1s steps(1) infinite,
					stop 5s steps(1) forwards;
			}
		}
	}

	/* Two jumps, a rest, then one more. Flashing more than three times a second can be
	   dangerous for some people, so please don't add more jumps or make this faster.
	   If you change a jump, change it in glitch-again too. */
	@keyframes glitch {
		0% {
			--cut: 62%;
			--slip: var(--strength);
		}
		8% {
			--cut: 35%;
			--slip: calc(var(--strength) * -1.5);
		}
		16% {
			--cut: initial;
			--slip: initial;
		}
		34% {
			--cut: 48%;
			--slip: calc(var(--strength) * 2);
		}
		42%,
		100% {
			--cut: initial;
			--slip: initial;
		}
	}

	/* The same three jumps as glitch, then a much longer rest. Change both together. */
	@keyframes glitch-again {
		0% {
			--cut: 62%;
			--slip: var(--strength);
		}
		2% {
			--cut: 35%;
			--slip: calc(var(--strength) * -1.5);
		}
		4% {
			--cut: initial;
			--slip: initial;
		}
		8.5% {
			--cut: 48%;
			--slip: calc(var(--strength) * 2);
		}
		10.5%,
		100% {
			--cut: initial;
			--slip: initial;
		}
	}

	/* Switches the glitch off by taking away the value of --on. It also waits a
	   moment first. Without that, waving the pointer on and off the words would
	   make them flash faster. */
	@keyframes stop {
		0% {
			--on: initial;
		}
		4% {
			--on: 1;
		}
		100% {
			--on: initial;
		}
	}
</style>
