<!--
  SwitchField: an on/off switch. The label sits beside it and is printed once.
  Use: <SwitchField name="sharing" label="Share a room?" bind:checked={sharing} />
-->
<script lang="ts">
	import FormField from './FormField.svelte';
	import type { SwitchFieldProps } from './types';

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
	}: SwitchFieldProps = $props();

	const uid = $props.id();
	let fieldId = $derived(id ?? `field-${uid}`);
	let helpId = $derived(`${fieldId}-help`);
	let errorId = $derived(`${fieldId}-error`);
	let hasError = $derived(touched && !!error);

	// Browsers ignore `readonly` on switches, so a read-only switch is turned off and a
	// hidden input sends its value.
	let off = $derived(disabled || readonly);

	// Where the field started, so a form's reset button puts it back there.
	const start = checked;
</script>

<FormField id={fieldId} {label} hideLabel {required} {error} {touched} {helpText}>
	<label class={['switch-container', { off, error: hasError }]}>
		<input
			type="checkbox"
			id={fieldId}
			name={readonly ? undefined : name}
			bind:checked
			defaultChecked={start}
			{required}
			disabled={off}
			class="switch-input"
			role="switch"
			aria-checked={checked}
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
		<span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
		<span class="switch-label">{label}{#if required}<span class="switch-required" aria-hidden="true"> *</span>{/if}</span>
	</label>
</FormField>

<style>
	/* The whole row is the button, and at least 44px tall. */
	.switch-container {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		position: relative;
		min-block-size: 2.75rem;
		cursor: pointer;
		user-select: none;
	}
	.switch-container.off {
		opacity: 0.6;
		cursor: not-allowed;
	}

	/* The real checkbox stays in place for keyboards and screen readers, just not drawn. */
	.switch-input {
		position: absolute;
		opacity: 0;
		inline-size: 1px;
		block-size: 1px;
		margin: 0;
	}

	.switch-track {
		position: relative;
		flex: none;
		inline-size: 3rem;
		block-size: 1.75rem;
		background-color: var(--ff-switch-off);
		border: 2px solid var(--ff-switch-off);
		box-sizing: border-box;
		border-radius: 1rem;
		transition: background-color 0.2s ease, border-color 0.2s ease;
	}
	.switch-thumb {
		position: absolute;
		inset-block-start: 0.125rem;
		inset-inline-start: 0.125rem;
		inline-size: 1.25rem;
		block-size: 1.25rem;
		background-color: #fff;
		border: 1px solid transparent;
		border-radius: 50%;
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
		/* Moving the start edge (not a translate) makes it slide the right way in both directions. */
		transition: inset-inline-start 0.2s ease;
	}
	.switch-input:checked + .switch-track {
		background-color: var(--ff-focus, #146ef5);
		border-color: var(--ff-focus, #146ef5);
	}
	.switch-input:checked + .switch-track .switch-thumb {
		inset-inline-start: 1.375rem;
	}
	.switch-container.error .switch-track {
		outline: 2px solid var(--ff-error, #dc2626);
		outline-offset: 2px;
	}
	.switch-input:focus-visible + .switch-track {
		outline: 2px solid var(--ff-focus, #146ef5);
		outline-offset: 2px;
	}

	.switch-label {
		font-size: 1rem;
		line-height: 1.4;
	}
	.switch-required {
		color: var(--ff-error-text);
	}

	/* High contrast removes background colours, so the track and knob are told apart by their
	   borders and the system colours instead. */
	@media (forced-colors: active) {
		.switch-track {
			forced-color-adjust: none;
			background-color: Canvas;
			border-color: ButtonText;
		}
		.switch-thumb {
			background-color: ButtonText;
			border-color: ButtonText;
		}
		.switch-input:checked + .switch-track {
			background-color: Highlight;
			border-color: Highlight;
		}
		.switch-input:checked + .switch-track .switch-thumb {
			background-color: HighlightText;
		}
		.switch-input:disabled + .switch-track {
			border-color: GrayText;
		}
		.switch-input:focus-visible + .switch-track {
			outline-color: Highlight;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.switch-track,
		.switch-thumb {
			transition: none;
		}
	}
</style>
