<script lang="ts">
	import FormField from './FormField.svelte';
	import type { TextareaFieldProps } from './types';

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
		rows = 4,
		maxlength,
		showCharCount = false,
		onblur,
		oninput
	}: TextareaFieldProps = $props();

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
	let charCountId = $derived(`${fieldId}-char-count`);

	/**
	 * Determine if field has error state for styling
	 */
	let hasError = $derived(touched && !!error);

	/**
	 * Calculate character count and remaining characters
	 */
	let charCount = $derived(value.length);
	let charsRemaining = $derived(maxlength ? maxlength - charCount : null);
	let isNearLimit = $derived(maxlength && charsRemaining !== null && charsRemaining <= 20);
</script>

<FormField id={fieldId} {label} {required} {error} {touched} {helpText}>
	<textarea
		id={fieldId}
		{name}
		bind:value
		defaultValue={start}
		{placeholder}
		{required}
		{disabled}
		{readonly}
		{rows}
		{maxlength}
		class={['textarea-field-input', { error: hasError }]}
		aria-invalid={hasError}
		aria-describedby={[
			helpText ? helpId : undefined,
			showCharCount && maxlength ? charCountId : undefined
		]
			.filter(Boolean)
			.join(' ') || undefined}
		aria-errormessage={hasError ? errorId : undefined}
		aria-required={required}
		oninput={() => oninput?.(value)}
		onblur={() => onblur?.()}
	></textarea>

	<!-- Character Count Display -->
	{#if showCharCount && maxlength}
		<div
			id={charCountId}
			class={['char-count', { 'near-limit': isNearLimit }]}
			aria-live="polite"
			aria-atomic="true"
		>
			{charCount} / {maxlength}
			{#if isNearLimit && charsRemaining !== null}
				<span class="chars-remaining">({charsRemaining} remaining)</span>
			{/if}
		</div>
	{/if}
</FormField>

<style>
	/* The box look comes from FormField. Only the size and the counter are special here. */
	.textarea-field-input {
		resize: vertical;
		min-block-size: 5rem;
	}
	.textarea-field-input:disabled {
		resize: none;
	}

	/* Character count */
	.char-count {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 0.375rem;
		margin-top: 0.25rem;
		font-size: 0.8125rem;
		color: var(--ff-muted);
	}
	.char-count.near-limit {
		color: var(--ff-warning-text);
		font-weight: 500;
	}
	.chars-remaining {
		color: inherit;
	}
</style>
