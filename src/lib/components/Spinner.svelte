<!--
  Spinner — three juggled balls, to keep somebody company while they wait.

  Its size follows font-size and its colour follows color, so there is nothing to set.
  It waits a moment before showing, as a flash is worse than nothing.

  No dependencies beyond Svelte 5.
  Start with:
    <Spinner label="Fetching your socks" />
-->
<script lang="ts" module>
	export interface SpinnerProps {
		/** What a screen reader hears. Use '' if the words are already on the page. */
		label?: string;
	}
</script>

<script lang="ts">
	let { label = 'Loading' }: SpinnerProps = $props();

	// Screen readers announce words that arrive in a status, more often than words
	// that were there when it appeared. So it starts empty.
	let arrived = $state(false);
	$effect(() => {
		const timer = setTimeout(() => (arrived = true), 300);
		return () => clearTimeout(timer);
	});
</script>

<span class="spinner" role={label ? 'status' : undefined} aria-hidden={label ? undefined : true}>
	<span class="balls" aria-hidden="true">
		<span class="ball"></span>
		<span class="ball"></span>
		<span class="ball"></span>
	</span>
	{#if label}<span class="words">{arrived ? label : ''}</span>{/if}
</span>

<style>
	.spinner {
		display: inline-block;
		position: relative;
		vertical-align: middle;
		margin-block: -0.2em; /* So that it doesn't make a line of text any taller. */
	}

	/* The space is here from the start. Only the balls wait to be seen. */
	.balls {
		display: block;
		position: relative;
		width: 1.6em;
		height: 1.4em;
		animation: appear 0s 300ms backwards;
	}

	.ball {
		position: absolute;
		left: 0;
		bottom: 0.1em;
		/* All border and no middle. High-contrast mode wipes backgrounds, but keeps borders. */
		border: 0.2em solid;
		border-radius: 50%;
		/* Across and back is one movement, and up and down is another. */
		animation:
			across 1.2s linear infinite,
			toss 1.2s infinite;
	}
	.ball:nth-child(2) {
		animation-delay: -0.4s;
	}
	.ball:nth-child(3) {
		animation-delay: -0.8s;
	}

	/* For screen readers only. */
	.words {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	@keyframes appear {
		from {
			visibility: hidden;
		}
	}
	@keyframes across {
		0%,
		100% {
			translate: 0;
		}
		62% {
			translate: 1.2em;
		}
	}
	/* Thrown high from the left hand, then passed back low. */
	@keyframes toss {
		0% {
			transform: translateY(0);
			animation-timing-function: cubic-bezier(0.33, 0.66, 0.66, 1);
		}
		31% {
			transform: translateY(-0.85em);
			animation-timing-function: cubic-bezier(0.33, 0, 0.66, 0.33);
		}
		62% {
			transform: translateY(0);
		}
		81% {
			transform: translateY(0.1em);
		}
	}

	/* No throwing: the three sit in a row and take turns to brighten. */
	@media (prefers-reduced-motion: reduce) {
		.ball {
			bottom: 0.5em;
			animation: glow 1.2s ease-in-out infinite;
		}
		.ball:nth-child(2) {
			left: 0.6em;
		}
		.ball:nth-child(3) {
			left: 1.2em;
		}
	}
	@keyframes glow {
		0%,
		60%,
		100% {
			opacity: 0.3;
		}
		30% {
			opacity: 1;
		}
	}
</style>
