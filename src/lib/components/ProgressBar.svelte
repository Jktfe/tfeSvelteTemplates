<!--
  ProgressBar — a name, a number, and a bar that fills up.

  It's the browser's own <progress>, which screen readers already know about, in our colours.
  Give it value={null} until you know how far it's got, and it drifts from side to side.

  To change the colour, set --progress-colour. To make it bigger, set font-size.

  No dependencies beyond Svelte 5.
  Start with <ProgressBar label="Uploading" value={42} />.
-->
<script lang="ts" module>
	export interface ProgressBarProps {
		/** What they're waiting for. */
		label: string;
		/** How far it's got, or null if you don't know yet. */
		value: number | null;
		/** What it's counting up to. */
		max?: number;
		/** Your own words for the number, such as "7 of 12 pieces". */
		format?: (value: number, max: number) => string;
	}
</script>

<script lang="ts">
	let { label, value, max = 100, format = percent }: ProgressBarProps = $props();

	const id = $props.id();

	/** How much is done, from 0 to 1. It's NaN if we don't know, or if there's nothing to count. */
	const share = $derived(value === null || !max ? NaN : Math.min(1, Math.max(0, value / max)));
	const known = $derived(!Number.isNaN(share));
	const words = $derived(known ? format(Math.min(max, Math.max(0, value!)), max) : undefined);

	/** It only says 0% if nothing's done, and 100% if everything is. */
	function percent(value: number, max: number) {
		const rounded = Math.round((value / max) * 100);
		return `${value > 0 && value < max ? Math.min(99, Math.max(1, rounded)) : rounded}%`;
	}
</script>

<div class="how-far">
	<label for={id}>{label}</label>
	<span>{words}</span>
	<!-- It's a new bar when we find out or lose track, as Svelte would turn "we don't know" into 0. -->
	{#key known}
		<progress {id} value={known ? share : undefined} aria-valuetext={words} style:--done={known ? `${share * 100}%` : undefined}></progress>
	{/key}
</div>

<style>
	.how-far {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.375em 1em;
		width: 100%;
		min-width: 0;
		line-height: 1.4;
	}
	label, span { min-width: 0; overflow-wrap: anywhere; }
	label { font-weight: 600; }
	span { margin-inline-start: auto; font-variant-numeric: tabular-nums; } /* Every digit is as wide as the next, so it doesn't wobble. */

	/* These two colours show up on a light page or a dark one. */
	progress {
		--full: var(--progress-colour, #6366f1);
		--empty: #8883;
		appearance: none;
		box-sizing: border-box;
		width: 100%;
		height: 0.75em;
		border: 1px solid transparent;
		border-radius: 1em;
		overflow: hidden;
		/* The full part is a picture of one colour, as wide as we've got. */
		background: linear-gradient(var(--full), var(--full)) left / var(--done, 30%) 100% no-repeat border-box var(--empty);
		transition: background-size 0.2s linear; /* Any slower, and it trails behind a quick upload. */
		print-color-adjust: exact; /* Browsers don't print backgrounds unless you ask. */
	}
	progress:dir(rtl) { background-position: right; }

	/* The browser paints a bar of its own on top, so hide that. The last one is Firefox's. */
	progress::-webkit-progress-bar { background: none; }
	progress::-webkit-progress-value { background: none; }
	progress::-moz-progress-bar { background: none; }

	/* We don't know how far it's got. */
	progress:indeterminate { animation: drift 1.6s infinite alternate ease-in-out; }
	@keyframes drift { from { background-position: left; } to { background-position: right; } }

	@media (prefers-reduced-motion: reduce) {
		progress { transition: none; }
		/* Stripes, as a plain bar standing still would look like a real amount. */
		progress:indeterminate { animation: none; background: repeating-linear-gradient(-45deg, var(--full) 0 0.4em, var(--empty) 0 0.8em) border-box; }
	}
	@media (forced-colors: active) {
		progress { forced-color-adjust: none; --full: Highlight; --empty: Canvas; border-color: CanvasText; } /* High contrast would hide it. */
	}
</style>
