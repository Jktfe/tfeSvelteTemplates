<!--
  RangeField: a slider with optional min/max labels and a live value. The slider is the browser's own.
  Use: <RangeField name="volume" label="Volume" bind:value={volume} min={0} max={100} />
-->
<script lang="ts">
	import FormField from './FormField.svelte';
	import type { RangeFieldProps } from './types';

	let {
		name,
		id,
		label,
		value = $bindable(0),
		helpText = '',
		required = false,
		disabled = false,
		readonly = false,
		error = '',
		touched = false,
		min,
		max,
		step = 1,
		showValue = false,
		showMinMax = false,
		onblur,
		oninput
	}: RangeFieldProps = $props();

	// Every instance gets its own id prefix from Svelte, so two forms with the
	// same field names on one page never share ids. `name` stays the form
	// submission key; pass `id` only when something outside needs to target
	// the control (e.g. a skip link or an external <label for>).
	const uid = $props.id();


	let fieldId = $derived(id ?? `field-${uid}`);
	let helpId = $derived(`${fieldId}-help`);
	let errorId = $derived(`${fieldId}-error`);

	/**
	 * Determine if field has error state for styling
	 */
	let hasError = $derived(touched && !!error);

	// Browsers ignore `readonly` on sliders, so a read-only slider is switched off and
	// a hidden input sends its value instead.
	let off = $derived(disabled || readonly);

	// Where the field started, so a form's reset button puts it back there.
	const start = value;

	// A finger moves the slider as soon as it lands. If it turns out to be scrolling the
	// page, the browser sends pointercancel, and we put the slider back where it was.
	let landedAt = 0;

	function putBack() {
		if (value === landedAt) return;
		value = landedAt;
		oninput?.(value);
	}
</script>

<FormField id={fieldId} {label} {required} {error} {touched} {helpText}>
	<div class="range-field-container">
		{#if showMinMax}
			<div class="range-labels">
				<span>{min}</span>
				<span>{max}</span>
			</div>
		{/if}

		<div class="range-input-wrapper">
			<!-- The browser's own slider: keyboard, touch and screen readers all come for free. -->
			<input
				type="range"
				id={fieldId}
				name={readonly ? undefined : name}
				bind:value
				defaultValue={start}
				{min}
				{max}
				{step}
				{required}
				disabled={off}
				class="range-input"
				aria-invalid={hasError}
				aria-describedby={helpText ? helpId : undefined}
				aria-errormessage={hasError ? errorId : undefined}
				oninput={() => oninput?.(value)}
				onpointerdown={() => (landedAt = value)}
				onpointercancel={putBack}
				onblur={() => onblur?.()}
			/>
			{#if readonly && !disabled}
				<input type="hidden" {name} {value} />
			{/if}

			{#if showValue}
				<!-- Not an <output>: Safari swaps the words in those when a form resets, and Svelte loses track of them. -->
				<span class="range-value">{value}</span>
			{/if}
		</div>
	</div>
</FormField>

<style>
	.range-field-container {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.range-labels {
		display: flex;
		justify-content: space-between;
		font-size: 0.8125rem;
		color: var(--ff-muted, inherit);
	}

	.range-input-wrapper {
		display: flex;
		align-items: center;
		gap: 1rem;
	}

	/* 44px tall so a thumb is easy to land on; the browser draws the track and thumb. */
	.range-input {
		flex: 1;
		min-inline-size: 0;
		block-size: 2.75rem;
		margin: 0;
		accent-color: var(--ff-focus, #146ef5);
		cursor: pointer;
	}

	.range-input:focus-visible {
		outline: 2px solid var(--ff-focus, #146ef5);
		outline-offset: 2px;
	}

	.range-input[aria-invalid='true'] {
		accent-color: var(--ff-error, #dc2626);
	}

	.range-input:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.range-value {
		min-inline-size: 3rem;
		padding: 0.375rem 0.75rem;
		font-size: 0.875rem;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		color: var(--ff-text, inherit);
		background-color: var(--ff-box-quiet, transparent);
		border: 1px solid var(--ff-line, currentColor);
		border-radius: 0.375rem;
		text-align: center;
	}
</style>
