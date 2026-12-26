<script lang="ts">
	import FormField from './FormField.svelte';
	import type { ColorFieldProps } from './types';

	let {
		name,
		id,
		label,
		value = $bindable('#146ef5'),
		helpText = '',
		required = false,
		disabled = false,
		readonly = false,
		error = '',
		touched = false,
		presetColors = [],
		showPresets = true,
		onblur,
		oninput
	}: ColorFieldProps = $props();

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

	/**
	 * Handle input changes
	 * Updates bound value and triggers optional callback
	 */
	function handleInput(e: Event) {
		const target = e.target as HTMLInputElement;
		value = target.value;
		oninput?.(value);
	}

	/**
	 * What is typed in the hex box. It follows the colour, but while someone is typing a
	 * half-finished code like "#12" we keep their text and leave the colour alone.
	 */
	let typed = $state<string | null>(null);

	// Where the field started, so a form's reset button puts it back there.
	const start = value;
	let container: HTMLDivElement;

	/** Waits a moment, so the whole page has had its chance to call the reset off. */
	function reset(event: Event) {
		if (event.target !== container.closest('form')) return;
		setTimeout(() => {
			if (event.defaultPrevented) return;
			typed = null;
			value = start;
		});
	}

	let hexText = $derived(typed ?? value);

	/** Accepts "#1a2b3c", "1a2b3c" and "#abc" (short form) and gives back "#aabbcc", or null. */
	function toHex(text: string): string | null {
		const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim());
		if (!m) return null;
		const digits = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
		return `#${digits.toLowerCase()}`;
	}

	function handleHexInput(e: Event) {
		typed = (e.target as HTMLInputElement).value;
		const hex = toHex(typed);
		if (hex && hex !== value) {
			value = hex;
			oninput?.(value);
		}
	}

	function handleHexBlur() {
		typed = null; // Back to showing the real colour, tidied up
		onblur?.();
	}

	/**
	 * Browsers ignore `readonly` on colour inputs, so a read-only field turns the picker off
	 * instead. A disabled input is not sent with the form, so we send the colour ourselves
	 * with a hidden input. The same goes for "nothing chosen yet" (value ""): the picker can only
	 * show black, so it stays out of the form and the hidden input sends the empty value.
	 */
	let pickerOff = $derived(disabled || readonly);
	let sendHidden = $derived(!disabled && (readonly || !value));

	/**
	 * Handle preset colour selection
	 */
	function selectPreset(presetValue: string) {
		if (disabled || readonly) return;
		value = presetValue;
		oninput?.(value);
	}

	/**
	 * Handle blur event
	 * Marks field as touched and triggers optional callback
	 */
	function handleBlur() {
		onblur?.();
	}
</script>

<svelte:document onreset={reset} />

<FormField id={fieldId} {label} {required} {error} {touched} {helpText}>
	<div class="color-field-container" bind:this={container}>
		<div class="color-input-wrapper">
			<!-- The browser's own colour input, at a size a finger can hit. It opens the
			     picker on click, tap, Enter or Space, so we don't need to rebuild any of that. -->
			<input
				type="color"
				id={fieldId}
				name={value && !readonly ? name : undefined}
				value={value || '#000000'}
				defaultValue={start || '#000000'}
				{required}
				disabled={pickerOff}
				class="color-input"
				aria-invalid={hasError}
				aria-describedby={helpText ? helpId : undefined}
				aria-errormessage={hasError ? errorId : undefined}
				aria-required={required}
				oninput={handleInput}
				onblur={handleBlur}
			/>

			{#if sendHidden}
				<input type="hidden" {name} {value} />
			{/if}

			<!-- The same colour as a code, which can be typed or pasted. No name, so only the
			     colour input above is sent with the form. -->
			<input
				type="text"
				value={hexText}
				defaultValue={start}
				{disabled}
				{readonly}
				spellcheck="false"
				autocomplete="off"
				placeholder="#rrggbb"
				class={['color-hex', { error: hasError }]}
				aria-label="Colour code, such as #146ef5"
				oninput={handleHexInput}
				onblur={handleHexBlur}
			/>
		</div>

		<!-- Preset Colours -->
		{#if showPresets && presetColors.length > 0}
			<div class="color-presets" role="group" aria-label="Preset colours">
				{#each presetColors as preset (preset)}
					<button
						type="button"
						class={[
							'preset-swatch',
							{ active: value.toLowerCase() === preset.toLowerCase() }
						]}
						style="background-color: {preset};"
						disabled={disabled || readonly}
						title={preset}
						aria-label="Select colour {preset}"
						onclick={() => selectPreset(preset)}
						tabindex={disabled || readonly ? -1 : 0}
					>
						{#if value.toLowerCase() === preset.toLowerCase()}
							<!-- Checkmark for selected preset -->
							<svg
								width="16"
								height="16"
								viewBox="0 0 16 16"
								fill="none"
								xmlns="http://www.w3.org/2000/svg"
								class="preset-check"
							>
								<path
									d="M3 8L6.5 11.5L13 5"
									stroke="white"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
								/>
							</svg>
						{/if}
					</button>
				{/each}
			</div>
		{/if}
	</div>
</FormField>

<style>
	.color-field-container {
		/* The page's light or dark choice, so every colour below can be written once. */
		color-scheme: light dark;
		--cf-text: light-dark(#1a202c, #f6f5f1);
		--cf-box: light-dark(#ffffff, #1b1d21);
		--cf-line: light-dark(#cbd5e0, #3a3f47);
		--cf-panel: light-dark(#f7fafc, #22252a);
		--cf-error: light-dark(#dc2626, #f87171);
		--cf-error-bg: light-dark(#fef2f2, #3a1d1f);
		--cf-focus: light-dark(#146ef5, #6ea8ff);

		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	:global([data-theme='light']) .color-field-container {
		color-scheme: light;
	}
	:global([data-theme='dark']) .color-field-container {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .color-field-container {
		color-scheme: light;
	}

	.color-input-wrapper {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	/* The browser's colour input, 44px square (a comfortable touch target). The swatch inside
	   fills the box; the two vendor pseudo-elements strip the browser's default padding. */
	.color-input {
		box-sizing: border-box;
		inline-size: 2.75rem;
		block-size: 2.75rem;
		flex-shrink: 0;
		padding: 2px;
		cursor: pointer;
		background: var(--cf-box);
		border: 2px solid var(--cf-line);
		border-radius: 0.5rem;
	}

	.color-input::-webkit-color-swatch-wrapper {
		padding: 0;
	}
	.color-input::-webkit-color-swatch {
		border: none;
		border-radius: 0.25rem;
	}
	.color-input::-moz-color-swatch {
		border: none;
		border-radius: 0.25rem;
	}

	.color-input:focus-visible,
	.color-hex:focus-visible {
		outline: 2px solid var(--cf-focus);
		outline-offset: 2px;
	}

	.color-input:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}

	.color-input[aria-invalid='true'] {
		border-color: var(--cf-error);
	}

	/* The colour as a code. It is a real text box, so it looks like one. */
	.color-hex {
		box-sizing: border-box;
		flex: 1;
		min-inline-size: 0;
		block-size: 2.75rem;
		padding: 0 0.875rem;
		font: inherit;
		font-family: ui-monospace, 'Courier New', monospace;
		font-size: 1rem; /* Any smaller, and an iPhone zooms in when you tap it. */
		color: var(--cf-text);
		background-color: var(--cf-box);
		border: 1px solid var(--cf-line);
		border-radius: 0.375rem;
		text-transform: uppercase;
	}

	.color-hex.error {
		border-color: var(--cf-error);
		background-color: var(--cf-error-bg);
	}

	.color-hex:disabled,
	.color-hex:read-only {
		background-color: var(--cf-panel);
	}

	.color-hex:disabled {
		cursor: not-allowed;
		opacity: 0.6;
	}

	/* Preset colours */
	.color-presets {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(2.75rem, 1fr));
		gap: 0.5rem;
		padding: 0.5rem;
		background-color: var(--cf-panel);
		border: 1px solid var(--cf-line);
		border-radius: 0.375rem;
	}

	.preset-swatch {
		position: relative;
		inline-size: 2.75rem;
		block-size: 2.75rem;
		border: 2px solid transparent;
		border-radius: 0.375rem;
		cursor: pointer;
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
		display: flex;
		align-items: center;
		justify-content: center;
		transition: transform 0.15s ease;
	}

	.preset-swatch:hover:not(:disabled) {
		transform: scale(1.1);
	}

	.preset-swatch:focus-visible {
		outline: 2px solid var(--cf-focus);
		outline-offset: 2px;
	}

	.preset-swatch.active {
		border-color: var(--cf-focus);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--cf-focus) 30%, transparent);
	}

	.preset-swatch:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.preset-check {
		filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.4));
	}

	/* Reduced motion: hover and focus changes land instantly. */
	@media (prefers-reduced-motion: reduce) {
		.preset-swatch {
			transition: none;
		}
	}
</style>
