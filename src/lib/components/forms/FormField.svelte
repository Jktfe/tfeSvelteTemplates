<!--
  FormField: the label, help text and error around one field, and the look all box-style fields share.
  Use: <FormField id="email" label="Email" {error} {touched}><input id="email" /></FormField>
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Id of the control the label points at. Help and error ids are built from it. */
		id?: string;
		/** True when the child is a group (radios, check boxes): the label then names the group. */
		group?: boolean;
		label: string;
		/** True when the control prints its own label (a switch, a single check box), so none is printed above. */
		hideLabel?: boolean;
		required?: boolean;
		error?: string;
		/** Errors only show once the field has been touched. */
		touched?: boolean;
		helpText?: string;
		children: Snippet;
	}

	let {
		id,
		group = false,
		label,
		hideLabel = false,
		required = false,
		error = '',
		touched = false,
		helpText = '',
		children
	}: Props = $props();

	// Used when FormField wraps a custom input and no id was given.
	const uid = $props.id();

	let visibleError = $derived(touched && error);
	let fieldId = $derived(id ?? `field-${uid}`);
	let labelId = $derived(`${fieldId}-label`);
	let helpId = $derived(`${fieldId}-help`);
	let errorId = $derived(`${fieldId}-error`);
</script>

<div class={['form-field', { 'has-error': visibleError }]}>
	<!-- Label -->
	{#if !hideLabel}
		<label id={labelId} for={group ? undefined : fieldId} class="field-label">
			{label}
			{#if required}
				<span class="required" aria-label="required">*</span>
			{/if}
		</label>
	{/if}

	<!-- Help Text -->
	{#if helpText}
		<p class="field-help" id={helpId}>
			{helpText}
		</p>
	{/if}

	<!-- Field Content (slot for input) -->
	<div class="field-input">
		{@render children()}
	</div>

	<!-- Error Message -->
	{#if visibleError}
		<span id={errorId} class="field-error" role="alert">
			{error}
		</span>
	{/if}
</div>

<style>
	:global(.dark) .form-field { color-scheme: dark; }
	:global([data-theme='light']) .form-field { color-scheme: light; }
	:global([data-theme='dark']) .form-field { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .form-field { color-scheme: light; }

	.form-field {
		color-scheme: light dark;
		/* The look of every box-style field, written once. Light value first, dark second.
		   Change a variable here, or on a wrapper around the form, to restyle all fields. */
		--ff-text: light-dark(#1a202c, #f2f1ed);
		--ff-muted: light-dark(#596677, #a3a9b3);
		--ff-box: light-dark(#ffffff, #1b1d21);
		--ff-box-quiet: light-dark(#f7fafc, #24272c);
		--ff-line: light-dark(#cbd5e0, #3d434c);
		--ff-line-hover: light-dark(#a0aec0, #5b6370);
		--ff-focus: light-dark(#146ef5, #6ea8ff);
		--ff-error: light-dark(#dc2626, #f87171);
		--ff-error-bg: light-dark(#fef2f2, #3a1d1f);
		--ff-error-text: light-dark(#b91c1c, #fca5a5);
		--ff-warning-text: light-dark(#b45309, #fbbf24);
		--ff-switch-off: light-dark(#8a94a3, #5b6370);
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		margin-bottom: 1.25rem;
	}

	.field-label {
		font-size: 0.875rem;
		font-weight: 500;
		color: inherit;
		display: block;
	}

	.required {
		color: var(--ff-error-text);
		margin-left: 0.125rem;
	}

	.field-help {
		font-size: 0.8125rem;
		color: var(--fg-2, inherit);
		margin: 0;
		line-height: 1.5;
	}

	.field-input {
		/* Container for the actual input element */
		/* Input elements styled by individual field components */
		display: block; /* Ensures block-level layout */
	}

	/* Text boxes, dropdowns, dates, times and text areas share this look. Check boxes, radios,
	   sliders and colour pickers are skipped by every rule (the :not list), so they keep their own. */
	.field-input :global(:is(input, select, textarea):not([type='checkbox'], [type='radio'], [type='range'], [type='color'], [type='hidden'])) {
		box-sizing: border-box;
		inline-size: 100%;
		padding: 0.625rem 0.875rem;
		font: inherit;
		font-size: 1rem; /* 16px: smaller makes iPhones zoom in when you tap */
		line-height: 1.5;
		color: var(--ff-text);
		background-color: var(--ff-box);
		border: 1px solid var(--ff-line);
		border-radius: 0.375rem;
		transition: border-color 0.15s ease-in-out;
	}

	.field-input :global(:is(input, select, textarea):not([type='checkbox'], [type='radio'], [type='range'], [type='color'], [type='hidden'])::placeholder) {
		color: var(--ff-muted);
	}

	.field-input :global(:is(input, select, textarea):not([type='checkbox'], [type='radio'], [type='range'], [type='color'], [type='hidden']):not(:disabled):hover) {
		border-color: var(--ff-line-hover);
	}

	/* A real outline (transparent ones turn solid in high-contrast mode) plus a coloured border. */
	.field-input :global(:is(input, select, textarea):not([type='checkbox'], [type='radio'], [type='range'], [type='color'], [type='hidden']):focus-visible) {
		outline: 2px solid transparent;
		border-color: var(--ff-focus);
		box-shadow: 0 0 0 2px var(--ff-focus);
	}

	.field-input :global(:is(input, select, textarea):not([type='checkbox'], [type='radio'], [type='range'], [type='color'], [type='hidden'])[aria-invalid='true']) {
		border-color: var(--ff-error);
		background-color: var(--ff-error-bg);
	}

	.field-input :global(:is(input, select, textarea):not([type='checkbox'], [type='radio'], [type='range'], [type='color'], [type='hidden'])[aria-invalid='true']:focus-visible) {
		border-color: var(--ff-error);
		box-shadow: 0 0 0 2px var(--ff-error);
	}

	.field-input :global(:is(input, select, textarea):not([type='checkbox'], [type='radio'], [type='range'], [type='color'], [type='hidden']):read-only:not(select)) {
		background-color: var(--ff-box-quiet);
		cursor: default;
	}

	.field-input :global(:is(input, select, textarea):not([type='checkbox'], [type='radio'], [type='range'], [type='color'], [type='hidden']):disabled) {
		background-color: var(--ff-box-quiet);
		color: var(--ff-muted);
		cursor: not-allowed;
		opacity: 0.6;
	}

	@media (prefers-reduced-motion: reduce) {
		.field-input :global(:is(input, select, textarea):not([type='checkbox'], [type='radio'], [type='range'], [type='color'], [type='hidden'])) {
			transition: none;
		}
	}

	.field-error {
		font-size: 0.875rem;
		color: var(--ff-error-text);
		display: flex;
		align-items: center;
		gap: 0.375rem;
	}

	.field-error::before {
		content: '⚠';
		font-size: 1rem;
	}

	/* Error state styling */
	.has-error .field-label {
		color: var(--ff-error-text);
	}

	/* Responsive adjustments */
	@media (max-width: 640px) {
		.form-field {
			margin-bottom: 1rem;
		}

		.field-label {
			font-size: 0.8125rem;
		}

		.field-help {
			font-size: 0.75rem;
		}
	}
</style>
