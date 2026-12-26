<!--
  CheckboxGroup: tick any number of options, with optional minimum and maximum. The boxes are
  the browser's own, so keyboard, touch and screen readers just work.
  Use: <CheckboxGroup name="treats" label="Treats" bind:values={treats} options={[{ value: 'a', label: 'A' }]} />
-->
<script lang="ts">
	import FormField from './FormField.svelte';
	import type { CheckboxGroupProps } from './types';

	let {
		name,
		id,
		label,
		values = $bindable<string[]>([]),
		options,
		helpText = '',
		required = false,
		disabled = false,
		readonly = false,
		error = '',
		touched = false,
		orientation = 'vertical',
		minSelected,
		maxSelected,
		onblur,
		oninput
	}: CheckboxGroupProps = $props();

	const uid = $props.id();
	let groupId = $derived(id ?? `checkbox-group-${uid}`);
	let helpId = $derived(`${groupId}-help`);
	let errorId = $derived(`${groupId}-error`);
	let labelId = $derived(`${groupId}-label`);
	// role="group" doesn't support aria-invalid / aria-errormessage, so the visible error
	// joins the help text in aria-describedby instead.
	let hasError = $derived(touched && !!error);

	// Browsers ignore `readonly` on check boxes, so a read-only group is turned off and hidden
	// inputs send what is ticked.
	let off = $derived(disabled || readonly);

	let isMaxReached = $derived(maxSelected !== undefined && values.length >= maxSelected);

	const rows = $derived(
		options.map((option, index) => {
			const checked = values.includes(String(option.value));
			return {
				option,
				optionId: `${groupId}-${index}`,
				checked,
				isDisabled: off || option.disabled || (isMaxReached && !checked)
			};
		})
	);

	// `blur` does not travel up from the boxes inside, `focusout` does. Only report when focus has
	// left the whole group, not when it moves from one option to the next.
	function leftGroup(e: FocusEvent) {
		if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) onblur?.();
	}

	// Where the group started, so a form's reset button puts it back there. (Svelte's own group
	// binding loses the ticks on reset for check boxes, so this listens for the reset instead.)
	const start = [...values];
	let group: HTMLDivElement;

	/** Waits a moment, so the whole page has had its chance to call the reset off. */
	function reset(event: Event) {
		if (event.target !== group.closest('form')) return;
		setTimeout(() => {
			if (!event.defaultPrevented) values = [...start];
		});
	}

	function handleChange(optionValue: string | number) {
		const valueStr = String(optionValue);
		if (values.includes(valueStr)) {
			values = values.filter((v) => v !== valueStr);
		} else if (!isMaxReached) {
			values = [...values, valueStr];
		}
		oninput?.(values);
	}
</script>

<svelte:document onreset={reset} />

<FormField id={groupId} group {label} {required} {error} {touched} {helpText}>
	<div
		role="group"
		id={groupId}
		bind:this={group}
		class={[
			'checkbox-group',
			{
				horizontal: orientation === 'horizontal',
				vertical: orientation === 'vertical',
				error: hasError
			}
		]}
		aria-labelledby={labelId}
		aria-describedby={[helpText ? helpId : undefined, hasError ? errorId : undefined]
			.filter(Boolean)
			.join(' ') || undefined}
		onfocusout={leftGroup}
	>
		{#each rows as { option, optionId, checked, isDisabled } (option.value)}
			<label class={['checkbox-option', { off: isDisabled }]}>
				<input
					type="checkbox"
					id={optionId}
					name={readonly ? undefined : name}
					value={option.value}
					{checked}
					defaultChecked={start.includes(String(option.value))}
					disabled={isDisabled}
					class="checkbox-input"
					onchange={() => handleChange(option.value)}
				/>
				<span class="checkbox-label">{option.label}</span>
			</label>
		{/each}
		{#if readonly && !disabled}
			{#each values as v (v)}
				<input type="hidden" {name} value={v} />
			{/each}
		{/if}
	</div>

	<!-- Selection count (if min/max specified) -->
	{#if (minSelected !== undefined || maxSelected !== undefined) && values.length > 0}
		<div class="selection-count" aria-live="polite">
			{values.length} selected
			{#if minSelected !== undefined && maxSelected !== undefined}
				(min: {minSelected}, max: {maxSelected})
			{:else if minSelected !== undefined}
				(min: {minSelected})
			{:else if maxSelected !== undefined}
				(max: {maxSelected})
			{/if}
		</div>
	{/if}
</FormField>

<style>
	/* Each row is the button, at least 44px tall. The box is the browser's own, drawn in the
	   page's accent colour. */
	.checkbox-group {
		display: flex;
		flex-direction: column;
	}
	.checkbox-group.horizontal {
		flex-direction: row;
		flex-wrap: wrap;
		column-gap: 1.5rem;
	}
	.checkbox-option {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-block-size: 2.75rem;
		cursor: pointer;
	}
	.checkbox-option.off {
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
	.checkbox-group.error .checkbox-input {
		outline: 2px solid var(--ff-error, #dc2626);
		outline-offset: 2px;
	}
	.checkbox-label {
		font-size: 1rem;
		line-height: 1.4;
	}
	.selection-count {
		margin-top: 0.5rem;
		font-size: 0.8125rem;
		color: var(--ff-muted, inherit);
	}
</style>
