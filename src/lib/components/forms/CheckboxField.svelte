<!--
  CheckboxField: one check box. The label sits beside it and is printed once.
  Use: <CheckboxField name="agree" label="I agree" bind:checked={agree} />
-->
<script lang="ts">
	import FormField from './FormField.svelte';
	import type { CheckboxFieldProps } from './types';

	let {
		name,
		id,
		label,
		checked = $bindable(false),
		helpText = '',
		required = false,
		disabled = false,
		readonly = false,
		error = '',
		touched = false,
		onblur,
		oninput
	}: CheckboxFieldProps = $props();

	const uid = $props.id();
	let fieldId = $derived(id ?? `field-${uid}`);
	let helpId = $derived(`${fieldId}-help`);
	let errorId = $derived(`${fieldId}-error`);
	let hasError = $derived(touched && !!error);

	// Browsers ignore `readonly` on check boxes, so a read-only one is turned off and a
	// hidden input sends its value.
	let off = $derived(disabled || readonly);

	// Where the field started, so a form's reset button puts it back there.
	const start = checked;
</script>

<FormField id={fieldId} {label} hideLabel {required} {error} {touched} {helpText}>
	<label class={['checkbox-container', { off, error: hasError }]}>
		<input
			type="checkbox"
			id={fieldId}
			name={readonly ? undefined : name}
			bind:checked
			defaultChecked={start}
			{required}
			disabled={off}
			class="checkbox-input"
			aria-invalid={hasError}
			aria-describedby={helpText ? helpId : undefined}
			aria-errormessage={hasError ? errorId : undefined}
			aria-required={required}
			onchange={() => oninput?.(checked)}
			onblur={() => onblur?.()}
		/>
		{#if readonly && !disabled && checked}
			<input type="hidden" {name} value="on" />
		{/if}
		<span class="checkbox-label">{label}{#if required}<span class="checkbox-required" aria-hidden="true"> *</span>{/if}</span>
	</label>
</FormField>

<style>
	/* The whole row is the button, at least 44px tall. The box is the browser's own, drawn
	   in the page's accent colour, so it matches light and dark without any extra work. */
	.checkbox-container {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-block-size: 2.75rem;
		cursor: pointer;
		user-select: none;
	}
	.checkbox-container.off {
		opacity: 0.6;
		cursor: not-allowed;
	}
	.checkbox-input {
		flex: none;
		inline-size: 1.375rem;
		block-size: 1.375rem;
		margin: 0;
		accent-color: var(--ff-focus, #146ef5);
		cursor: inherit;
	}
	.checkbox-input:focus-visible {
		outline: 2px solid var(--ff-focus, #146ef5);
		outline-offset: 2px;
	}
	.checkbox-container.error .checkbox-input {
		outline: 2px solid var(--ff-error, #dc2626);
		outline-offset: 2px;
	}
	.checkbox-label {
		font-size: 1rem;
		line-height: 1.4;
	}
	.checkbox-required {
		color: var(--ff-error-text);
	}
</style>
