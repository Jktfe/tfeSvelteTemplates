<!--
  Combobox — a box you type in to find a choice in a long list. It can take one choice, or several.

  Up and Down move through the list, Enter chooses, and Escape closes it.
  Backspace in an empty box takes away the last choice.

  For a short list, use the browser's own <select> instead.

  No dependencies beyond Svelte 5.
  Start with:
    <Combobox label="Country" options={[{ value: 'fr', label: 'France' }]} bind:value={country} />
-->
<script lang="ts" module>
	export interface ComboboxOption {
		/** What your code gets. */
		value: string;
		/** What people see, and search. */
		label: string;
	}

	export interface ComboboxProps {
		/** The words above the box. */
		label: string;
		options: ComboboxOption[];
		/** The choice, or a list of them with `multiple`. */
		value?: string | string[] | null;
		/** Lets people choose more than one. */
		multiple?: boolean;
		/** What to call the choice in a form. */
		name?: string;
		/** The hint in an empty box. */
		placeholder?: string;
		/** What the list says when nothing matches. */
		emptyMessage?: string;
		disabled?: boolean;
	}
</script>

<script lang="ts">
	import { tick } from 'svelte';

	let {
		label,
		options,
		value = $bindable(),
		multiple = false,
		name,
		placeholder = 'Search…',
		emptyMessage = 'No matches',
		disabled = false
	}: ComboboxProps = $props();

	const id = $props.id();
	const start = $state.snapshot(value); // A form's reset button goes back to this. A copy, as the page can add to its own list.
	let input: HTMLInputElement;
	let list = $state<HTMLElement>();

	let isOpen = $state(false);
	let query = $state('');
	/** Which row Enter would choose. -1 is none of them. */
	let active = $state(-1);

	/** One choice or several, this is always a list. */
	const chosen = $derived([value || []].flat());
	const nameOf = (choice: string) => options.find((option) => option.value === choice)?.label ?? choice;
	/** With several, the choices are next to the box. With one, it's in the box. */
	const single = $derived(multiple || !chosen.length ? '' : nameOf(chosen[0]));

	const matches = $derived.by(() => {
		const search = query.trim().toLowerCase();
		return options.filter((option) => option.label.toLowerCase().includes(search) && !(multiple && chosen.includes(option.value)));
	});

	/** What screen readers say: the row the keyboard is on, or that nothing matches. */
	const spoken = $derived(matches.length ? matches[active] && `${id}-${active}` : `${id}-empty`);

	async function moveTo(row: number) {
		active = row;
		await tick();
		list?.children[row]?.scrollIntoView({ block: 'nearest' });
	}

	function open() {
		if (isOpen) return;
		isOpen = true;
		mouseAt = '';
		moveTo(matches.findIndex((option) => chosen.includes(option.value)));
	}

	function close() {
		isOpen = false;
		query = '';
	}

	async function choose(choice: string) {
		value = multiple ? [...chosen, choice] : choice;
		query = '';
		active = 0;
		if (multiple) return;
		close();
		await tick();
		input.select(); // So typing starts a new search.
	}

	function remove(choice: string) {
		value = multiple ? chosen.filter((other) => other !== choice) : null;
		input.focus();
	}

	// When the list scrolls under a mouse that's still, browsers say it moved. So we check that it really did.
	let mouseAt = '';
	function followMouse(event: PointerEvent, row: number) {
		const place = `${event.clientX},${event.clientY}`;
		if (mouseAt && mouseAt !== place) active = row;
		mouseAt = place;
	}

	function onkeydown(event: KeyboardEvent) {
		// In Japanese or Chinese, these keys help to write a word.
		if (event.isComposing) return;

		if (event.key === 'Enter' && event.repeat) {
			event.preventDefault(); // Holding it a moment too long shouldn't choose twice, or send the form.
		} else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			const last = matches.length - 1;
			if (!isOpen) open();
			else if (event.key === 'ArrowDown') moveTo(active < last ? active + 1 : 0);
			else moveTo(active > 0 ? active - 1 : last);
		} else if (event.key === 'Enter' && isOpen && matches[active]) {
			event.preventDefault();
			choose(matches[active].value);
		} else if (event.key === 'Enter' && query.trim()) {
			event.preventDefault(); // Nothing matches, so don't send the form with some other choice.
		} else if (event.key === 'Escape' && isOpen) {
			event.preventDefault();
			close();
		} else if (event.key === 'Backspace' && !input.value && chosen.length && !event.repeat) {
			// Holding the key down clears what they typed, and stops there.
			remove(chosen[chosen.length - 1]);
		}
	}

	/** Waits a moment, so the whole page has had its chance to call the reset off. */
	function reset(event: Event) {
		if (event.target !== input.form) return;
		setTimeout(() => {
			if (event.defaultPrevented) return;
			close();
			value = start;
		});
	}

	/** Puts the list on top of the page, so nothing can cut it off. Older browsers keep it just below the box. */
	function putOnTop(list: HTMLElement) {
		if (window.CSS?.supports('top: anchor(bottom)')) list.showPopover?.();
	}
</script>

<svelte:document onreset={reset} />

<div class="combobox">
	<label for={id}>{label}</label>

	<div class="field" style:anchor-name="--{id}">
		{#if multiple}
			{#each chosen as choice (choice)}
				<span class="choice">
					{nameOf(choice)}
					<button type="button" aria-label="Remove {nameOf(choice)}" {disabled} onclick={() => remove(choice)}>×</button>
				</span>
			{/each}
		{/if}

		<!-- The keyboard stays in the box. aria-activedescendant tells screen readers what to say. -->
		<input
			bind:this={input}
			{id}
			type="text"
			role="combobox"
			autocomplete="off"
			aria-autocomplete="list"
			aria-expanded={isOpen}
			aria-controls="{id}-list"
			aria-activedescendant={isOpen ? spoken : undefined}
			placeholder={single || placeholder}
			{disabled}
			value={isOpen ? query : single}
			defaultValue={single}
			oninput={(event) => {
				query = event.currentTarget.value;
				isOpen = true;
				moveTo(0);
			}}
			{onkeydown}
			onfocus={open}
			onclick={open}
			onblur={close}
		/>
	</div>

	<!-- The box holds the name people see. These hold the value, for a form. -->
	{#each chosen as choice (choice)}
		<input type="hidden" {name} value={choice} {disabled} />
	{/each}

	{#if isOpen}
		<!-- Pressing the list would take the keyboard out of the box, and that closes it. So we stop that. -->
		<ul
			bind:this={list}
			id="{id}-list"
			role="listbox"
			aria-label={label}
			tabindex="-1"
			popover="manual"
			style:position-anchor="--{id}"
			onmousedown={(event) => event.preventDefault()}
			{@attach putOnTop}
		>
			{#each matches as option, row (option.value)}
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<li
					id="{id}-{row}"
					role="option"
					class={{ active: row === active }}
					aria-selected={chosen.includes(option.value)}
					onclick={() => choose(option.value)}
					onpointermove={(event) => followMouse(event, row)}
				>
					{option.label}
				</li>
			{:else}
				<li id="{id}-empty" role="option" aria-selected="false" aria-disabled="true">{emptyMessage}</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	/* Follows the page's light or dark theme, or the computer's if the page hasn't said. */
	.combobox {
		color-scheme: light dark;
		--accent: var(--combobox-color, light-dark(#4f46e5, #a5b4fc));
		--paper: light-dark(white, #1c1c28);
		--ink: light-dark(#1c1c28, #f1f1f5);
		--line: light-dark(#8a8a99, #77778c);
		position: relative;
		width: 100%;
		max-width: 28rem;
	}
	:global([data-theme='light']) .combobox {
		color-scheme: light;
	}
	:global([data-theme='dark']) .combobox {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .combobox {
		color-scheme: light;
	}

	label {
		display: block;
		margin-bottom: 0.4rem;
		font-weight: 600;
	}

	.field {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		padding: 0.5rem;
		border: 1px solid var(--line);
		border-radius: 0.75rem;
		background: var(--paper);
		color: var(--ink);
	}
	.field:focus-within {
		outline: 2px solid var(--accent);
		outline-offset: 1px;
	}
	.field:has(input:disabled) {
		opacity: 0.5;
	}

	input {
		flex: 1 1 8rem;
		min-width: 0;
		padding: 0.25rem;
		border: 0;
		outline: 0; /* The whole field shows it instead. */
		background: none;
		color: inherit;
		font: inherit;
	}
	input::placeholder {
		color: inherit;
		opacity: 0.7;
	}

	.choice {
		display: flex;
		align-items: center;
		padding-inline-start: 0.6rem;
		border-radius: 0.5rem;
		background: color-mix(in srgb, var(--accent) 20%, transparent);
		overflow-wrap: anywhere;
	}
	button {
		min-width: 1.75rem;
		min-height: 1.75rem;
		padding: 0;
		border: 0;
		border-radius: 0.5rem;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	button:focus-visible {
		background: var(--accent);
		color: var(--paper);
	}
	@media (hover: hover) {
		button:hover {
			background: var(--accent);
			color: var(--paper);
		}
	}
	/* Room for a finger. */
	@media (pointer: coarse) {
		button {
			min-width: 2.75rem;
			min-height: 2.75rem;
		}
	}

	ul {
		display: block;
		position: absolute;
		z-index: 1;
		inset: calc(100% + 0.4rem) 0 auto;
		box-sizing: border-box;
		width: auto;
		max-height: min(16rem, 40vh);
		margin: 0;
		padding: 0.3rem;
		overflow-y: auto;
		border: 1px solid var(--line);
		border-radius: 0.75rem;
		background: var(--paper);
		color: var(--ink);
		list-style: none;
		box-shadow: 0 1rem 2.5rem rgb(0 0 0 / 0.25);
	}
	@supports (top: anchor(bottom)) {
		ul {
			position: fixed;
			inset: anchor(bottom) auto auto anchor(left);
			width: anchor-size(width);
			margin: 0.4rem 0;
			position-try-fallbacks: flip-block; /* Above the box, if there's no room below. */
		}
	}

	li {
		padding: 0.65rem 0.6rem;
		border-radius: 0.5rem;
		cursor: pointer;
	}
	li[aria-disabled] {
		opacity: 0.7;
		cursor: default;
	}
	.active {
		background: var(--accent);
		color: var(--paper);
		outline: 2px solid transparent; /* High contrast takes the background away, and shows this instead. */
		outline-offset: -2px;
	}
	[aria-selected='true'] {
		font-weight: 700;
	}
	[aria-selected='true']::after {
		content: ' ✓';
		content: ' ✓' / ''; /* The empty part stops screen readers saying "tick". */
	}
</style>
