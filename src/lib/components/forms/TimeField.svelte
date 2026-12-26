<script lang="ts">
	import FormField from './FormField.svelte';
	import type { TimeFieldProps } from './types';

	let {
		name,
		id,
		label,
		value = $bindable(''),
		placeholder = '',
		helpText = '',
		required = false,
		disabled = false,
		readonly = false,
		error = '',
		touched = false,
		min,
		max,
		onblur,
		oninput
	}: TimeFieldProps = $props();

	// Every instance gets its own id prefix from Svelte, so two forms with the
	// same field names on one page never share ids. `name` stays the form
	// submission key; pass `id` only when something outside needs to target
	// the control (e.g. a skip link or an external <label for>).
	const uid = $props.id();

	// Where the field started, so a form's reset button puts it back there.
	const start = value;

	/**
	 * Generate IDs for aria associations
	 */
	let fieldId = $derived(id ?? `field-${uid}`);
	let helpId = $derived(`${fieldId}-help`);
	let errorId = $derived(`${fieldId}-error`);

	/**
	 * Determine if field has error state for styling
	 */
	let hasError = $derived(touched && !!error);
</script>

<FormField id={fieldId} {label} {required} {error} {touched} {helpText}>
	<input
		type="time"
		id={fieldId}
		{name}
		bind:value
		defaultValue={start}
		{placeholder}
		{required}
		{disabled}
		{readonly}
		{min}
		{max}
		class={['time-field-input', { error: hasError }]}
		aria-invalid={hasError}
		aria-describedby={helpText ? helpId : undefined}
		aria-errormessage={hasError ? errorId : undefined}
		aria-required={required}
		oninput={() => oninput?.(value)}
		onblur={() => onblur?.()}
	/>
</FormField>

<style>
	/* The box look comes from FormField. Only the picker icon is special here. */
	.time-field-input {
		cursor: pointer;
	}
	.time-field-input::-webkit-calendar-picker-indicator {
		cursor: pointer;
		opacity: 0.7;
		transition: opacity 0.15s ease;
	}
	.time-field-input::-webkit-calendar-picker-indicator:hover {
		opacity: 1;
	}
	/* Vendor pseudo-elements get their own rules: one unknown selector in a
	   shared list would make the other engine drop the whole rule. */
	@media (prefers-reduced-motion: reduce) {
		.time-field-input::-webkit-calendar-picker-indicator {
			transition: none;
		}
	}
</style>
