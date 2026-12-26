<!--
  DataGridFilters — a panel of filters for a table of staff.

  It doesn't filter anything itself. It tells your page what people asked for,
  and your page decides which rows to show.

  It has ticks for departments and statuses, a range of salaries, and a range of
  hire dates. For another kind of table, change those four to suit it.

  No dependencies beyond Svelte 5.
  Start with:
    <DataGridFilters departments={['Kitchen', 'Reception']} onFiltersChange={(filters) => …} />
-->
<script lang="ts" module>
	export interface DataGridFilterValues {
		/** The ones that are ticked. An empty list means any of them will do. */
		departments: string[];
		statuses: string[];
		/** With no limit, these are -Infinity and Infinity, so "more than" and "less than" still work. */
		salaryMin: number;
		salaryMax: number;
		/** Such as '2026-06-15', or '' for any day. */
		hireDateFrom: string;
		hireDateTo: string;
	}

	export interface DataGridFiltersProps {
		departments?: string[];
		statuses?: string[];
		/** The lowest and highest salaries that the sliders reach. */
		salaryRange?: { min: number; max: number };
		/** How far one step of a slider goes. */
		salaryStep?: number;
		/** Whether the panel is open. */
		open?: boolean;
		/** Gets the filters when the page loads, and each time they change. */
		onFiltersChange?: (filters: DataGridFilterValues) => void;
	}
</script>

<script lang="ts">
	let {
		departments = [],
		statuses = [],
		salaryRange = { min: 30000, max: 150000 },
		salaryStep = 5000,
		open = $bindable(false),
		onFiltersChange
	}: DataGridFiltersProps = $props();

	const everyone = (): DataGridFilterValues => ({
		departments: [],
		statuses: [],
		salaryMin: -Infinity,
		salaryMax: Infinity,
		hireDateFrom: '',
		hireDateTo: ''
	});

	let filters = $state(everyone());

	/** How many of the four filters are in use. */
	const inUse = $derived(
		[
			filters.departments.length,
			filters.statuses.length,
			filters.salaryMin > -Infinity || filters.salaryMax < Infinity,
			filters.hireDateFrom || filters.hireDateTo
		].filter(Boolean).length
	);

	// A snapshot is a plain copy, so your page can't change our filters by accident.
	$effect(() => onFiltersChange?.($state.snapshot(filters)));

	let summary: HTMLElement;
	function clearAll() {
		filters = everyone();
		summary.focus(); // The button is about to go, and the keyboard needs somewhere to be.
	}

	// A slider at its end means "no limit". The two can't cross, as each pushes the other along.
	function setLowest(salary: number) {
		filters.salaryMin = salary <= salaryRange.min ? -Infinity : salary;
		if (salary > filters.salaryMax) setHighest(salary);
	}
	function setHighest(salary: number) {
		// If the steps don't fit the range exactly, the last one stops a little short of the end.
		filters.salaryMax = salary > salaryRange.max - salaryStep ? Infinity : salary;
		if (salary < filters.salaryMin) setLowest(salary);
	}

	// Dates push each other too, but only once you leave the box. While someone types 2026,
	// the year is 0002 for a moment.
	const wrongWayRound = () => filters.hireDateFrom && filters.hireDateTo && filters.hireDateFrom > filters.hireDateTo;

	// A finger moves a slider as soon as it lands. If it turns out to be scrolling the
	// page, the browser sends pointercancel, and we put both sliders back where they were.
	let before = { salaryMin: 0, salaryMax: 0 };
	const remember = () => (before = { salaryMin: filters.salaryMin, salaryMax: filters.salaryMax });
	const putBack = () => Object.assign(filters, before);

	const money = (amount: number) => (Number.isFinite(amount) ? `£${amount.toLocaleString('en-GB')}` : 'no limit');

	const salaries = $derived.by(() => {
		const { salaryMin, salaryMax } = filters;
		if (salaryMin === -Infinity && salaryMax === Infinity) return 'Any salary';
		if (salaryMax === Infinity) return `${money(salaryMin)} or more`;
		if (salaryMin === -Infinity) return `Up to ${money(salaryMax)}`;
		return `${money(salaryMin)} to ${money(salaryMax)}`;
	});
</script>

<div class="data-filters">
	<details bind:open>
		<summary bind:this={summary}>
			Filters
			{#if inUse}<span class="in-use">{inUse} in use</span>{/if}
		</summary>

		<div class="panel">
			{#if departments.length}
				<fieldset>
					<legend>Department</legend>
					{#each departments as choice (choice)}
						<label><input type="checkbox" value={choice} bind:group={filters.departments} /> {choice}</label>
					{/each}
				</fieldset>
			{/if}

			{#if statuses.length}
				<fieldset>
					<legend>Status</legend>
					{#each statuses as choice (choice)}
						<label><input type="checkbox" value={choice} bind:group={filters.statuses} /> {choice}</label>
					{/each}
				</fieldset>
			{/if}

			<fieldset>
				<legend>{salaries}</legend>
				<label>
					Lowest salary
					<input
						type="range"
						min={salaryRange.min}
						max={salaryRange.max}
						step={salaryStep}
						aria-valuetext={money(filters.salaryMin)}
						value={Math.max(filters.salaryMin, salaryRange.min)}
						oninput={(event) => setLowest(event.currentTarget.valueAsNumber)}
						onpointerdown={remember}
						onpointercancel={putBack}
					/>
				</label>
				<label>
					Highest salary
					<input
						type="range"
						min={salaryRange.min}
						max={salaryRange.max}
						step={salaryStep}
						aria-valuetext={money(filters.salaryMax)}
						value={Math.min(filters.salaryMax, salaryRange.max)}
						oninput={(event) => setHighest(event.currentTarget.valueAsNumber)}
						onpointerdown={remember}
						onpointercancel={putBack}
					/>
				</label>
			</fieldset>

			<fieldset>
				<legend>Hired</legend>
				<label>
					From
					<input
						type="date"
						max={filters.hireDateTo}
						bind:value={filters.hireDateFrom}
						onblur={() => wrongWayRound() && (filters.hireDateTo = filters.hireDateFrom)}
					/>
				</label>
				<label>
					To
					<input
						type="date"
						min={filters.hireDateFrom}
						bind:value={filters.hireDateTo}
						onblur={() => wrongWayRound() && (filters.hireDateFrom = filters.hireDateTo)}
					/>
				</label>
			</fieldset>
		</div>
	</details>

	{#if inUse}
		<button type="button" onclick={clearAll}>Clear all</button>
	{/if}
</div>

<style>
	/* Follows the page's light or dark theme, or the computer's if the page hasn't said. */
	.data-filters {
		color-scheme: light dark;
		--accent: var(--filters-color, light-dark(#175dcc, #80b8ff));
		--paper: light-dark(white, #1f2937);
		--line: light-dark(#8a8a99, #77778c);
		position: relative;
		container-type: inline-size; /* For the small-space rule further down. */
		box-sizing: border-box;
		width: 100%;
		border: 1px solid var(--line);
		border-radius: 0.75rem;
		background: var(--paper);
		color: light-dark(#1f2937, #f9fafb);
		overflow-wrap: anywhere; /* Long words break when the text is large. */
		accent-color: var(--accent); /* Colours the ticks and the sliders. */
	}
	:global([data-theme='light']) .data-filters {
		color-scheme: light;
	}
	:global([data-theme='dark']) .data-filters {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .data-filters {
		color-scheme: light;
	}

	summary {
		padding: 1rem;
		padding-inline-end: 7rem; /* Room for "Clear all". */
		border-radius: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.in-use {
		display: inline-block;
		margin-inline-start: 0.25rem;
		padding: 0.1rem 0.6rem;
		border-radius: 1rem;
		background: var(--accent);
		color: var(--paper);
		font-size: 0.8rem;
	}

	/* This sits next to the summary, not inside it, as a button in a button confuses screen readers. */
	button {
		position: absolute;
		top: 0.6rem;
		inset-inline-end: 0.75rem;
		padding: 0.35rem 0.75rem;
		border: 1px solid var(--line);
		border-radius: 0.5rem;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 0.9rem;
		cursor: pointer;
	}
	button:hover {
		background: color-mix(in srgb, var(--accent) 20%, transparent);
	}
	/* With no room beside the title, "Clear all" goes underneath. */
	@container (width < 14em) {
		summary {
			padding-inline-end: 1rem;
		}
		button {
			position: static;
			margin: 0 1rem 1rem;
		}
	}
	:is(summary, button, input):focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.panel {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 8.5rem), 1fr));
		gap: 1.25rem;
		padding: 0.5rem 1rem 1.25rem;
	}
	fieldset {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend {
		margin-bottom: 0.5rem;
		padding: 0;
		font-weight: 700;
	}
	label {
		display: block;
		margin-bottom: 0.5rem;
	}

	[type='range'],
	[type='date'] {
		display: block;
		box-sizing: border-box;
		width: 100%;
		margin: 0.25rem 0 0;
	}
	[type='date'] {
		min-width: 0;
		padding: 0.35rem;
		border: 1px solid var(--line);
		border-radius: 0.5rem;
		background: none;
		color: inherit;
		font: inherit;
	}
</style>
