<!--
  Slider — choose a number by sliding a handle.

  It's a real range input, so the arrow keys, Home and End, touch and screen
  readers all work by themselves. The number is always shown beside the label.

  No dependencies beyond Svelte 5.
  Start with:
    <Slider bind:value={custard} label="How much custard?" />
-->
<script lang="ts" module>
	import type { HTMLInputAttributes } from 'svelte/elements';

	/** Anything else, such as `name`, `disabled` or `onchange`, goes straight to the input. */
	export interface SliderProps extends Omit<HTMLInputAttributes, 'value' | 'type' | 'defaultValue'> {
		/** What they're choosing. Everybody sees it. */
		label: string;
		/** The number. Use bind:value. It starts at the lowest if you leave it out. */
		value?: number;
		min?: number;
		max?: number;
		/** How far each press of an arrow key goes. */
		step?: number;
		/** How to write the number, such as `(n) => n + '%'`. */
		format?: (value: number) => string;
	}
</script>

<script lang="ts">
	let { label, min = 0, max = 100, step = 1, value = $bindable(min), format = String, id, ...rest }: SliderProps = $props();

	const uid = $props.id();
	/** Where a form's reset button goes back to. */
	const start = value;
	/** How much of the line to colour in, from 0 to 100. */
	const filled = $derived(((value - min) / (max - min || 1)) * 100);

	// A finger moves the slider as soon as it lands. If it turns out to be scrolling the
	// page, the browser sends pointercancel, and we put the slider back where it was.
	let landedAt = '';

	function putBack(event: Event & { currentTarget: HTMLInputElement }) {
		event.currentTarget.value = landedAt;
		event.currentTarget.dispatchEvent(new Event('input', { bubbles: true }));
	}
</script>

<div class="slider">
	<div class="words">
		<label for={id ?? uid}>{label}</label>
		<!-- Screen readers get this from the input. -->
		<span aria-hidden="true">{format(value)}</span>
	</div>
	<div class="line">
		<div class="filled" style:width="{filled}%"></div>
		<input
			id={id ?? uid}
			{...rest}
			type="range"
			{min}
			{max}
			{step}
			defaultValue={start}
			bind:value
			aria-valuetext={format(value)}
			onpointerdown={(event) => (landedAt = event.currentTarget.value)}
			onpointercancel={putBack}
		/>
	</div>
</div>

<style>
	/* Follows the page's light or dark theme, or the computer's if the page hasn't said. */
	.slider {
		--colour: var(--slider-colour, light-dark(#4f46e5, #a5b4fc));
		color-scheme: light dark;
		width: 100%;
		color: var(--slider-ink, light-dark(#1f2430, #eceef4));
	}
	:global([data-theme='light']) .slider {
		color-scheme: light;
	}
	:global([data-theme='dark']) .slider {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .slider {
		color-scheme: light;
	}
	.slider:has(:disabled) {
		opacity: 0.6;
	}

	.words {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
	}
	label {
		font-weight: 600;
	}
	span {
		font-variant-numeric: tabular-nums; /* Every digit is as wide as the next, so it doesn't wobble. */
	}
	/* The number keeps to one line, and the label wraps instead. A very long one still leaves room for it. */
	.words > :last-child {
		flex: none;
		max-width: 65%;
		text-align: end;
	}

	/* The line is drawn behind, and the input on top is see-through apart from its handle. */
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
		max-width: 100%;
		height: 0.5rem;
		border: 1px solid transparent; /* High-contrast mode draws this in. */
		border-radius: 1rem;
		background: light-dark(#c3c9d6, #555c70);
	}
	.filled {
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
	/* The outline goes round the handle, where people are looking. */
	input:focus-visible {
		outline: none;
	}
	input:focus-visible::-webkit-slider-thumb {
		outline: 3px solid var(--slider-ink, light-dark(#1f2430, #eceef4));
		outline-offset: 2px;
	}
	input:focus-visible::-moz-range-thumb {
		outline: 3px solid var(--slider-ink, light-dark(#1f2430, #eceef4));
		outline-offset: 2px;
	}
</style>
