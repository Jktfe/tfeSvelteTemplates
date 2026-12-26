<!--
  FilterChips — a row of chips that people press to narrow down a list. They can choose
  as many as they like, and Clear lets them start again.

  Each chip is a real check box, so the keyboard, forms and screen readers just work.
  You do the narrowing: it only tells you what's chosen.

  No dependencies beyond Svelte 5.
  Start with <FilterChips label="Only show" options={['Alive', 'Musical']} bind:selected />
-->
<script lang="ts" module>
	export interface FilterChip {
		value: string;
		label: string;
		/** A number to show after the words. */
		count?: number;
	}

	export interface FilterChipsProps {
		/** The words above the chips. */
		label: string;
		/** Plain words, or a value and a label for each. */
		options: (string | FilterChip)[];
		/** The ones that are chosen. Use bind:selected. */
		selected?: string[];
		/** The name to send them under, if they're in a form. */
		name?: string;
	}
</script>

<script lang="ts">
	let { label, options, selected = $bindable([]), name }: FilterChipsProps = $props();

	const start = $state.snapshot(selected); // A form's reset button goes back to this. A copy, as the page can add to its own list.
	const chips = $derived(options.map((option): FilterChip => (typeof option === 'string' ? { value: option, label: option } : option)));
	let row: HTMLElement;

	function choose(value: string, on: boolean) {
		if (on === selected.includes(value)) return;
		selected = on ? [...selected, value] : selected.filter((other) => other !== value);
	}

	function clear(event: MouseEvent) {
		selected = [];
		// Clear is about to hide, so don't leave the keyboard on it. The page may scroll to show where
		// it went, but not for a mouse or a finger. A press from the keyboard has a detail of 0.
		row.querySelector('input')?.focus({ preventScroll: event.detail !== 0 });
	}

	// Holding Enter on Clear carries on here, on the first chip, where it would send the form.
	function stopHeldEnter(event: KeyboardEvent) {
		if (event.key === 'Enter' && event.repeat) event.preventDefault();
	}
</script>

<fieldset class="tfe-chips">
	<legend>{label}</legend>
	<div class="tfe-chips-row" bind:this={row}>
		{#each chips as { value, label, count } (value)}
			<label>
				<input
					type="checkbox"
					{name}
					{value}
					defaultChecked={start.includes(value)}
					bind:checked={() => selected.includes(value), (on) => choose(value, on)}
					onkeydown={stopHeldEnter}
				/>
				<span class="tfe-chip">
					<!-- A plus, and then a tick, so it never depends on colour. -->
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /><path d="M4 13l5 5L20 7" /></svg>
					<span>{label}</span>
					{#if count !== undefined}<span class="tfe-chip-count">{count}</span>{/if}
				</span>
			</label>
		{/each}
		<button type="button" class={['tfe-chips-clear', { 'tfe-chips-unused': !selected.length }]} onclick={clear}>Clear</button>
	</div>
</fieldset>

<style>
	/* Light or dark: data-theme if the page sets one, otherwise the system. */
	.tfe-chips { color-scheme: light dark; }
	:global([data-theme='light']) .tfe-chips { color-scheme: light; }
	:global([data-theme='dark']) .tfe-chips { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .tfe-chips { color-scheme: light; }

	.tfe-chips {
		min-width: 0;
		max-width: 100%;
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		padding: 0 0 0.6rem;
		font-weight: 600;
		line-height: 1.5;
	}

	.tfe-chips-clear {
		min-height: 2.75rem;
		padding: 0 0.6rem;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-decoration: underline;
		cursor: pointer;
	}

	/* Hidden from everybody, the keyboard too, until there's something to clear. */
	.tfe-chips-unused {
		visibility: hidden;
	}

	.tfe-chips-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	label {
		position: relative;
		display: flex;
		max-width: 100%;
		cursor: pointer;
	}

	/* Still there for the keyboard and screen readers, and as big as the whole chip. */
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: inherit;
	}

	.tfe-chip {
		display: flex;
		align-items: center;
		gap: 0.4em;
		box-sizing: border-box;
		min-width: 0;
		min-height: 2.75rem; /* Room for a thumb. */
		padding-block: 0.4rem;
		padding-inline: 0.75rem 1rem;
		border: 1px solid;
		border-color: light-dark(#79818e, #8b94a3);
		border-radius: 1.375rem;
		line-height: 1.3;
		overflow-wrap: anywhere;
		transition: background-color 0.15s, color 0.15s;
	}

	.tfe-chip-count {
		font-size: 0.85em;
		font-variant-numeric: tabular-nums;
	}

	svg {
		flex: none;
		width: 1em;
		height: 1em;
		fill: none;
		stroke: currentColor;
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	input:not(:checked) + .tfe-chip path:last-child,
	input:checked + .tfe-chip path:first-child {
		display: none;
	}

	input:checked + .tfe-chip {
		border-color: transparent;
		background-color: var(--filter-chips-colour, light-dark(#1d2a44, #dfe7f7));
		color: var(--filter-chips-ink, light-dark(#fff, #14181f));
	}

	input:focus-visible + .tfe-chip {
		outline: 3px solid currentColor;
		outline-offset: 2px;
	}

	.tfe-chips-clear:focus-visible {
		outline: 3px solid currentColor;
		outline-offset: -3px;
	}

	@media (hover: hover) {
		input:not(:checked):hover + .tfe-chip { border-color: currentColor; }
	}

	@media (prefers-reduced-motion: reduce) {
		.tfe-chip { transition: none; }
	}
</style>
