<script lang="ts">
	import FormField from './FormField.svelte';
	import type { SelectFieldProps } from './types';

	let {
		name,
		id,
		label,
		value = $bindable(''),
		options,
		placeholder = '',
		helpText = '',
		required = false,
		disabled = false,
		readonly = false,
		error = '',
		touched = false,
		onblur,
		oninput
	}: SelectFieldProps = $props();

	// Every instance gets its own id prefix from Svelte, so two forms with the
	// same field names on one page never share ids. `name` stays the form
	// submission key; pass `id` only when something outside needs to target
	// the control (e.g. a skip link or an external <label for>).
	const uid = $props.id();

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

	// Where the field started, so a form's reset button puts it back there.
	const start = value;

	// Browsers ignore `readonly` on dropdowns (a letter key still changes them), so a read-only
	// one is turned off and a hidden input sends its value.
	let off = $derived(disabled || readonly);
</script>

<FormField id={fieldId} {label} {required} {error} {touched} {helpText}>
	<div class="select-field-container">
		<select
			id={fieldId}
			name={readonly ? undefined : name}
			bind:value={() => String(value ?? ''), (next) => (value = next)}
			{required}
			disabled={off}
			class={['select-field-input', { error: hasError, readonly: readonly }]}
			aria-invalid={hasError}
			aria-describedby={helpText ? helpId : undefined}
			aria-errormessage={hasError ? errorId : undefined}
			aria-required={required}
			onchange={() => oninput?.(value)}
			onblur={() => onblur?.()}
		>
			<!-- Placeholder option -->
			{#if placeholder}
				<option value="" disabled selected={String(start ?? '') === ''}>
					{placeholder}
				</option>
			{/if}

			<!-- Options list -->
			{#each options as option (option.value)}
				<option
					value={String(option.value)}
					disabled={option.disabled}
					selected={String(start ?? '') === String(option.value)}
				>
					{option.label}
				</option>
			{/each}
		</select>

		{#if readonly && !disabled}
			<input type="hidden" {name} {value} />
		{/if}

		<!-- Custom dropdown arrow icon -->
		<div class="select-arrow" aria-hidden="true">
			<svg
				width="12"
				height="8"
				viewBox="0 0 12 8"
				fill="none"
				xmlns="http://www.w3.org/2000/svg"
			>
				<path
					d="M1 1.5L6 6.5L11 1.5"
					stroke="currentColor"
					stroke-width="1.5"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			</svg>
		</div>
	</div>
</FormField>

<style>
	/* The box look comes from FormField. Only the custom arrow is special here. */
	.select-field-container {
		position: relative;
		display: flex;
		align-items: stretch;
	}
	.select-field-input {
		flex: 1;
		padding-inline-end: 2.5rem; /* room for the arrow */
		cursor: pointer;
		appearance: none;
	}
	.select-field-input.readonly {
		background-color: var(--ff-box-quiet);
		cursor: default;
		pointer-events: none;
	}
	.select-arrow {
		position: absolute;
		inset-inline-end: 0.875rem;
		top: 50%;
		transform: translateY(-50%);
		pointer-events: none;
		color: var(--ff-muted, currentColor);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.select-field-input:disabled ~ .select-arrow {
		opacity: 0.4;
	}
</style>
