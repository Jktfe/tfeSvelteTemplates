<!--
  RangeSlider — choose a lowest and a highest number, on one line.

  It's two real range inputs, one on top of the other, so the arrow keys, touch
  and screen readers all work by themselves. A press goes to the nearest handle,
  and the handles can't cross.

  No dependencies beyond Svelte 5.
  Start with:
    <RangeSlider bind:low={coolest} bind:high={hottest} label="Porridge" />
-->
<script lang="ts" module>
	export interface RangeSliderProps {
		/** What they're choosing. Everybody sees it. */
		label: string;
		/** The lower number. Use bind:low. It starts at min if you leave it out. */
		low?: number;
		/** The higher number. Use bind:high. It starts at max if you leave it out. */
		high?: number;
		min?: number;
		max?: number;
		/** How far each press of an arrow key goes. */
		step?: number;
		/** How to write each number, such as `(n) => '£' + n`. */
		format?: (value: number) => string;
		/** What screen readers call each handle, after the label. */
		lowLabel?: string;
		highLabel?: string;
		/** In a form, both numbers are sent under this name, the lower one first. */
		name?: string;
		disabled?: boolean;
	}
</script>

<script lang="ts">
	let {
		label,
		min = 0,
		max = 100,
		step = 1,
		low = $bindable(min),
		high = $bindable(max),
		format = String,
		lowLabel = 'lowest',
		highLabel = 'highest',
		name,
		disabled = false
	}: RangeSliderProps = $props();

	const uid = $props.id();
	/** Where a form's reset button goes back to. */
	const start = { low, high };
	/** How far along the line a number is, from 0 to 1. */
	const along = (value: number) => (value - min) / (max - min || 1);

	/** Where both handles were when a press landed, if they were in the same place. */
	let joinedAt: number | undefined;

	function slide(which: 'low' | 'high') {
		if (joinedAt !== undefined) {
			// They look like one handle, so nobody knows which they've got. Whichever way they pull, that one moves.
			const pulledTo = which === 'low' ? low : high;
			low = Math.min(pulledTo, joinedAt);
			high = Math.max(pulledTo, joinedAt);
		} else if (which === 'low') {
			low = Math.min(low, high); // They stop when they meet.
		} else {
			high = Math.max(low, high);
		}
	}

	// A finger moves a handle as soon as it lands. If it turns out to be scrolling the
	// page, the browser sends pointercancel, and we put both back where they were.
	let landedAt = { low, high };
	function land() {
		landedAt = { low, high };
		joinedAt = low === high ? low : undefined;
	}
	const letGo = () => (joinedAt = undefined);
	function putBack() {
		({ low, high } = landedAt);
		letGo();
	}
</script>

<div class="range-slider" role="group" aria-labelledby={uid}>
	<div class="words">
		<span class="label" id={uid}>{label}</span>
		<!-- Screen readers get these from the inputs. -->
		<span aria-hidden="true"><b>{format(low)}</b> – <b>{format(high)}</b></span>
	</div>
	<div class="line" style:--low={along(low)} style:--high={along(high)} style:--middle={along((low + high) / 2)}>
		<div class="filled"></div>
		<input
			class="low"
			type="range"
			{min}
			{max}
			{step}
			{name}
			{disabled}
			defaultValue={start.low}
			bind:value={low}
			aria-label="{label}, {lowLabel}"
			aria-valuetext={format(low)}
			oninput={() => slide('low')}
			onpointerdown={land}
			onpointerup={letGo}
			onpointercancel={putBack}
		/>
		<div class="halo"></div>
		<input
			class="high"
			type="range"
			{min}
			{max}
			{step}
			{name}
			{disabled}
			defaultValue={start.high}
			bind:value={high}
			aria-label="{label}, {highLabel}"
			aria-valuetext={format(high)}
			oninput={() => slide('high')}
			onpointerdown={land}
			onpointerup={letGo}
			onpointercancel={putBack}
		/>
		<div class="halo"></div>
	</div>
</div>

<style>
	/* Follows the page's light or dark theme, or the computer's if the page hasn't said. */
	.range-slider {
		--colour: var(--range-colour, light-dark(#4f46e5, #a5b4fc));
		color-scheme: light dark;
		width: 100%;
		color: var(--range-ink, light-dark(#1f2430, #eceef4));
	}
	:global([data-theme='light']) .range-slider {
		color-scheme: light;
	}
	:global([data-theme='dark']) .range-slider {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .range-slider {
		color-scheme: light;
	}
	.range-slider:has(:disabled) {
		opacity: 0.6;
	}

	.words {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
	}
	.label {
		font-weight: 600;
	}
	.words {
		font-variant-numeric: tabular-nums; /* Every digit is as wide as the next, so it doesn't wobble. */
	}

	/* The numbers keep to one line, and the label wraps instead. Very long ones break at the dash. */
	.words > :last-child {
		flex: none;
		max-width: 65%;
		text-align: end;
	}
	b {
		font-weight: inherit;
		white-space: nowrap;
	}

	/* The line is drawn behind, and the inputs on top are see-through apart from their handles. */
	.line {
		position: relative;
		height: 2.75rem; /* Easy to hit with a thumb. */
	}
	.line::before,
	.filled {
		content: '';
		position: absolute;
		top: calc(50% - 0.25rem);
		box-sizing: border-box;
		width: 100%;
		height: 0.5rem;
		border: 1px solid transparent; /* High-contrast mode draws this in. */
		border-radius: 1rem;
		background: light-dark(#c3c9d6, #555c70);
	}
	.filled {
		inset-inline: calc(var(--low) * 100%) calc((1 - var(--high)) * 100%);
		width: auto;
		background: var(--colour);
	}
	@media (forced-colors: active) {
		.filled {
			forced-color-adjust: none;
			background: Highlight;
		}
	}

	input {
		appearance: none;
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		background: transparent;
		cursor: pointer;
	}
	input:disabled {
		cursor: not-allowed;
	}
	/*
	 * Each input is cut off halfway between the two handles, so a press goes to the nearest one.
	 * They overlap by a pixel, to hide the join when both handles are in the same place.
	 */
	.low {
		clip-path: inset(0 calc((1 - var(--middle)) * 100% - 0.5px) 0 0);
	}
	.high {
		clip-path: inset(0 0 0 calc(var(--middle) * 100% - 0.5px));
	}
	.low:dir(rtl) {
		clip-path: inset(0 0 0 calc((1 - var(--middle)) * 100% - 0.5px));
	}
	.high:dir(rtl) {
		clip-path: inset(0 calc(var(--middle) * 100% - 0.5px) 0 0);
	}

	/* The same handle twice, as browsers skip a rule if they don't know every name in it. */
	input::-webkit-slider-thumb {
		appearance: none;
		box-sizing: border-box;
		width: 1.5rem;
		height: 1.5rem;
		border: 3px solid var(--colour);
		border-radius: 50%;
		background: #fff;
	}
	input::-moz-range-thumb {
		box-sizing: border-box;
		width: 1.5rem;
		height: 1.5rem;
		border: 3px solid var(--colour);
		border-radius: 50%;
		background: #fff;
	}
	/* The keyboard's outline is drawn separately, as the inputs would cut theirs off. */
	input:focus-visible {
		outline: none;
	}
	.halo {
		position: absolute;
		inset-inline-start: calc(var(--at) * (100% - 1.5rem));
		top: calc(50% - 0.75rem);
		width: 1.5rem;
		height: 1.5rem;
		border-radius: 50%;
		pointer-events: none;
	}
	.low + .halo {
		--at: var(--low);
	}
	.high + .halo {
		--at: var(--high);
	}
	input:focus-visible + .halo {
		outline: 3px solid;
		outline-offset: 2px;
	}
</style>
