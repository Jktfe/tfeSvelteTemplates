<script lang="ts">
	import FormField from './FormField.svelte';
	import type { NumberFieldProps } from './types';

	let {
		name,
		id,
		label,
		value = $bindable<number | null>(0),
		placeholder = '',
		helpText = '',
		required = false,
		disabled = false,
		readonly = false,
		error = '',
		touched = false,
		min,
		max,
		step = 1,
		onblur,
		oninput
	}: NumberFieldProps = $props();

	// Every instance gets its own id prefix from Svelte, so two forms with the
	// same field names on one page never share ids. `name` stays the form
	// submission key; pass `id` only when something outside needs to target
	// the control (e.g. a skip link or an external <label for>).
	const uid = $props.id();

	let fieldId = $derived(id ?? `field-${uid}`);
	let helpId = $derived(`${fieldId}-help`);
	let errorId = $derived(`${fieldId}-error`);

	let hasError = $derived(touched && !!error);

	// Where the field started, so a form's reset button puts it back there.
	const start = value;

	// The browser's own stepUp and stepDown do the sums (0.1 + 0.1 + 0.1 is 0.3, not
	// 0.30000000000000004) and stay inside min and max. An emptied box is `null`.
	let box: HTMLInputElement;
	function nudge(direction: 'stepUp' | 'stepDown') {
		if (disabled || readonly) return;
		box[direction]();
		// Tell the binding (and `oninput`) the box changed.
		box.dispatchEvent(new Event('input', { bubbles: true }));
	}
</script>

<FormField id={fieldId} {label} {required} {error} {touched} {helpText}>
	<div class="number-field-container">
		<!-- − and + are 44px buttons for fingers. The box still takes typing and the arrow keys. -->
		{#if !readonly}
			<button
				type="button"
				class="number-btn"
				onclick={() => nudge('stepDown')}
				disabled={disabled || (min !== undefined && value !== null && value <= min)}
				aria-label="Decrement {label}"
				tabindex="-1"
			>
				<svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true">
					<path d="M2 6L10 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
				</svg>
			</button>
		{/if}
		<input
			id={fieldId}
			{name}
			type="number"
			bind:this={box}
			bind:value
			defaultValue={start}
			{placeholder}
			{required}
			{disabled}
			{readonly}
			{min}
			{max}
			{step}
			class="number-field-input"
			aria-invalid={hasError}
			aria-describedby={helpText ? helpId : undefined}
			aria-errormessage={hasError ? errorId : undefined}
			aria-required={required}
			oninput={() => oninput?.(value)}
			onblur={() => onblur?.()}
		/>
		{#if !readonly}
			<button
				type="button"
				class="number-btn"
				onclick={() => nudge('stepUp')}
				disabled={disabled || (max !== undefined && value !== null && value >= max)}
				aria-label="Increment {label}"
				tabindex="-1"
			>
				<svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true">
					<path d="M6 2L6 10M2 6L10 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
				</svg>
			</button>
		{/if}
	</div>
</FormField>

<style>
	/* The box look comes from FormField. Here: the − and + buttons either side. */
	.number-field-container {
		display: flex;
		align-items: stretch;
		gap: 0.5rem;
	}

	.number-field-input {
		flex: 1;
		min-inline-size: 0;
		text-align: center;
		appearance: textfield; /* our own buttons replace the tiny browser arrows */
	}
	.number-field-input::-webkit-inner-spin-button,
	.number-field-input::-webkit-outer-spin-button {
		appearance: none;
		margin: 0;
	}

	.number-btn {
		flex: none;
		inline-size: 2.75rem;
		min-block-size: 2.75rem;
		display: grid;
		place-items: center;
		padding: 0;
		color: var(--ff-text, inherit);
		background-color: var(--ff-box-quiet, transparent);
		border: 1px solid var(--ff-line, currentColor);
		border-radius: 0.375rem;
		cursor: pointer;
	}
	.number-btn:hover:not(:disabled) {
		border-color: var(--ff-line-hover, currentColor);
	}
	.number-btn:focus-visible {
		outline: 2px solid var(--ff-focus, currentColor);
		outline-offset: 2px;
	}
	.number-btn:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}
</style>
