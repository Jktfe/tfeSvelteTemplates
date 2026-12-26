<!--
  RadioGroup: pick one option from a few. The radios are the browser's own, so keyboard arrows,
  touch and screen readers just work.
  Use: <RadioGroup name="bed" label="Bed" bind:value={bed} options={[{ value: 'a', label: 'A' }]} />
-->
<script lang="ts">
	import FormField from './FormField.svelte';
	import type { RadioGroupProps } from './types';

	let {
		name,
		id,
		label,
		value = $bindable(''),
		options,
		helpText = '',
		required = false,
		disabled = false,
		readonly = false,
		error = '',
		touched = false,
		orientation = 'vertical',
		onblur,
		oninput
	}: RadioGroupProps = $props();

	const uid = $props.id();
	let groupId = $derived(id ?? `radio-group-${uid}`);
	let helpId = $derived(`${groupId}-help`);
	let errorId = $derived(`${groupId}-error`);
	let labelId = $derived(`${groupId}-label`);
	let hasError = $derived(touched && !!error);

	// Browsers ignore `readonly` on radios, so a read-only group is turned off and a hidden
	// input sends the chosen value.
	let off = $derived(disabled || readonly);

	const rows = $derived(
		options.map((option, index) => ({
			option,
			optionId: `${groupId}-${index}`,
			isDisabled: off || option.disabled
		}))
	);

	// `blur` does not travel up from the boxes inside, `focusout` does. Only report when focus has
	// left the whole group, not when it moves from one option to the next.
	function leftGroup(e: FocusEvent) {
		if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) onblur?.();
	}

	// Where the group started, so a form's reset button puts it back there. Svelte sends `null`
	// when reset clears the radios.
	const start = value;
	const group = {
		get picked() {
			return String(value);
		},
		set picked(next: string | null) {
			value = next ?? start;
		}
	};
</script>

<FormField id={groupId} group {label} {required} {error} {touched} {helpText}>
	<div
		role="radiogroup"
		id={groupId}
		class={[
			'radio-group',
			{
				horizontal: orientation === 'horizontal',
				vertical: orientation === 'vertical',
				error: hasError
			}
		]}
		aria-labelledby={labelId}
		aria-invalid={hasError}
		aria-describedby={helpText ? helpId : undefined}
		aria-errormessage={hasError ? errorId : undefined}
		aria-required={required}
		onfocusout={leftGroup}
	>
		{#each rows as { option, optionId, isDisabled } (option.value)}
			<label class={['radio-option', { off: isDisabled }]}>
				<input
					type="radio"
					id={optionId}
					name={readonly ? undefined : name}
					value={String(option.value)}
					defaultChecked={String(option.value) === String(start)}
					bind:group={group.picked}
					{required}
					disabled={isDisabled}
					class="radio-input"
					onchange={() => oninput?.(value)}
				/>
				<span class="radio-label">{option.label}</span>
			</label>
		{/each}
		{#if readonly && !disabled && value !== ''}
			<input type="hidden" {name} {value} />
		{/if}
	</div>
</FormField>

<style>
	/* Each row is the button, at least 44px tall. The radio is the browser's own, drawn in the
	   page's accent colour. */
	.radio-group {
		display: flex;
		flex-direction: column;
	}
	.radio-group.horizontal {
		flex-direction: row;
		flex-wrap: wrap;
		column-gap: 1.5rem;
	}
	.radio-option {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-block-size: 2.75rem;
		cursor: pointer;
	}
	.radio-option.off {
		opacity: 0.6;
		cursor: not-allowed;
	}
	.radio-input {
		flex: none;
		inline-size: 1.375rem;
		block-size: 1.375rem;
		margin: 0;
		accent-color: var(--ff-focus, #146ef5);
		cursor: inherit;
	}
	.radio-input:focus-visible {
		outline: 2px solid var(--ff-focus, #146ef5);
		outline-offset: 2px;
	}
	.radio-group.error .radio-input {
		outline: 2px solid var(--ff-error, #dc2626);
		outline-offset: 2px;
	}
	.radio-label {
		font-size: 1rem;
		line-height: 1.4;
	}
</style>
