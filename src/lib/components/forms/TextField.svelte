<!--
  TextField: a text box for text, email, url, tel, password or search.
  Use: <TextField name="email" label="Email" type="email" bind:value={email} />
-->
<script lang="ts">
	import FormField from './FormField.svelte';
	import type { TextFieldProps } from './types';

	let {
		name,
		id,
		label,
		type = 'text',
		value = $bindable(''),
		placeholder = '',
		helpText = '',
		required = false,
		disabled = false,
		readonly = false,
		error = '',
		touched = false,
		maxlength,
		pattern,
		autocomplete,
		onblur,
		oninput
	}: TextFieldProps = $props();

	const uid = $props.id();
	let fieldId = $derived(id ?? `field-${uid}`);
	let helpId = $derived(`${fieldId}-help`);
	let errorId = $derived(`${fieldId}-error`);
	// Errors show only once the field has been touched.
	let hasError = $derived(touched && !!error);

	// Where the field started, so a form's reset button puts it back there.
	const start = value;
</script>

<FormField id={fieldId} {label} {required} {error} {touched} {helpText}>
	<input
		id={fieldId}
		{name}
		{type}
		bind:value
		defaultValue={start}
		{placeholder}
		{required}
		{disabled}
		{readonly}
		{maxlength}
		{pattern}
		autocomplete={autocomplete as any}
		class={['text-field-input', { error: hasError }]}
		aria-invalid={hasError}
		aria-describedby={helpText ? helpId : undefined}
		aria-errormessage={hasError ? errorId : undefined}
		aria-required={required}
		oninput={() => oninput?.(value)}
		onblur={() => onblur?.()}
	/>
</FormField>

<style>
	/* The box look (colours, borders, focus, error, dark mode) comes from FormField. */
</style>
