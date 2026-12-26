<!--
  DataGridBasic — a table that people can sort, search and turn the pages of.

  On a phone, each row becomes a card, with every heading next to its value.
  It's happy with up to about 2,000 rows. For more, or for changing what's in
  the cells, use DataGridAdvanced. The same columns work in both.

  No dependencies beyond Svelte 5.
  Start with:
    <DataGridBasic {data} columns={[{ id: 'name', header: 'Name' }]} label="Guests" />
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface DataGridColumn {
		/** Which part of each row to show. 'name' shows row.name. */
		id: string;
		header: string;
		/** A 'date' is a day, written as '2026-06-20'. */
		type?: 'text' | 'number' | 'date';
		/** Turns a value into the words people see, such as 'Out sick' for 'sick'. */
		formatter?: (value: any, row?: any) => string;
		sortable?: boolean;
	}

	export interface DataGridBasicProps<T> {
		data: T[];
		columns: DataGridColumn[];
		/** What the table is about. Screen readers say it. */
		label?: string;
		searchable?: boolean;
		/** How many rows to show at once. 0 shows them all. */
		pageSize?: number;
		/** Draws each cell your own way. It gets the row, the column, and the words we'd have shown. */
		cell?: Snippet<[T, DataGridColumn, string]>;
	}
</script>

<script lang="ts" generics="T extends Record<string, any>">
	let { data, columns, label = 'Table', searchable = true, pageSize = 10, cell }: DataGridBasicProps<T> = $props();

	let search = $state('');
	let sortedBy = $state('');
	let backwards = $state(false);
	let page = $state(1);

	const days = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
	const alphabet = new Intl.Collator('en-GB', { numeric: true }); // Puts Room 9 before Room 10.

	/** The words people see in a cell. */
	function words(row: T, column: DataGridColumn): string {
		const value = row[column.id];
		if (value == null || value === '') return '';
		if (column.formatter) return column.formatter(value, row);
		if (column.type === 'number') return Number(value).toLocaleString('en-GB');
		if (column.type === 'date') {
			// Without a time, the browser reads a day as midnight in UTC, which is the day before in New York.
			const date = new Date(/^\d{4}-\d\d-\d\d$/.test(value) ? `${value}T00:00` : value);
			return isNaN(date.getTime()) ? String(value) : days.format(date);
		}
		return String(value);
	}

	// Searching looks at the words people can see.
	const found = $derived.by(() => {
		const wanted = search.trim().toLowerCase();
		return data.filter((row) => !wanted || columns.some((column) => words(row, column).toLowerCase().includes(wanted)));
	});

	// Sorting looks at the real values, so £9 comes before £10, and May comes before June.
	const sorted = $derived.by(() => {
		if (!sortedBy) return found;
		const empty = (row: T) => row[sortedBy] == null || row[sortedBy] === '';
		return [...found].sort((a, b) => {
			if (empty(a) || empty(b)) return Number(empty(a)) - Number(empty(b)); // Empty ones always go last.
			const [first, second] = [a[sortedBy], b[sortedBy]];
			const sameKind = typeof first === typeof second && typeof first !== 'string';
			return (sameKind ? Number(first) - Number(second) : alphabet.compare(first, second)) * (backwards ? -1 : 1);
		});
	});

	const pages = $derived(pageSize > 0 ? Math.max(1, Math.ceil(sorted.length / pageSize)) : 1);
	const current = $derived(Math.min(page, pages)); // The last page may have just disappeared.
	const start = $derived((current - 1) * pageSize);
	const shown = $derived(pageSize > 0 ? sorted.slice(start, start + pageSize) : sorted);

	function sortBy(id: string) {
		backwards = sortedBy === id && !backwards;
		sortedBy = id;
		page = 1;
	}
</script>

<div class="data-grid">
	{#if searchable}
		<input type="search" placeholder="Search" aria-label="Search: {label}" bind:value={search} oninput={() => (page = 1)} />
	{/if}

	<!-- Turning rows into cards can make browsers forget that this is a table, so the roles remind them. -->
	<div class="scroller">
		<!-- svelte-ignore a11y_no_redundant_roles -->
		<table role="table" aria-label={label}>
			<thead role="rowgroup">
				<tr role="row">
					{#each columns as column, i (i)}
						<th
							role="columnheader"
							scope="col"
							class={column.type}
							aria-sort={sortedBy !== column.id ? undefined : backwards ? 'descending' : 'ascending'}
						>
							{#if column.sortable === false}
								{column.header}
							{:else}
								<button type="button" onclick={() => sortBy(column.id)}>
									{column.header}
									<span aria-hidden="true">{sortedBy !== column.id ? '↕' : backwards ? '↓' : '↑'}</span>
								</button>
							{/if}
						</th>
					{/each}
				</tr>
			</thead>
			<tbody role="rowgroup">
				{#each shown as row (row.id ?? row)}
					<tr role="row">
						{#each columns as column, i (i)}
							<td role="cell" class={column.type} data-heading={column.header}>
								{#if cell}{@render cell(row, column, words(row, column))}{:else}{words(row, column)}{/if}
							</td>
						{/each}
					</tr>
				{:else}
					<tr role="row"><td role="cell" colspan={columns.length}>{search ? 'Nothing matches that.' : 'Nothing here yet.'}</td></tr>
				{/each}
			</tbody>
		</table>
	</div>

	<div class="pages">
		<!-- At the first and last pages these stay focusable, so the keyboard doesn't lose its place. -->
		{#if pages > 1}
			<button type="button" aria-disabled={current === 1} onclick={() => (page = Math.max(1, current - 1))}>Previous</button>
		{/if}
		<span role="status">
			{#if pages > 1}{start + 1} to {start + shown.length} of {sorted.length}{:else if search}{sorted.length} found{/if}
		</span>
		{#if pages > 1}
			<button type="button" aria-disabled={current === pages} onclick={() => (page = Math.min(pages, current + 1))}>Next</button>
		{/if}
	</div>
</div>

<style>
	/* Follows the page's light or dark theme, or the computer's if the page hasn't said. */
	.data-grid {
		color-scheme: light dark;
		--accent: var(--grid-color, light-dark(#175dcc, #80b8ff));
		--paper: light-dark(white, #1f2937);
		--line: light-dark(#8a8a99, #77778c);
		--faint: color-mix(in srgb, var(--accent) 7%, var(--paper));
		container-type: inline-size; /* For the cards further down. */
		width: 100%;
		color: light-dark(#1f2937, #f9fafb);
	}
	:global([data-theme='light']) .data-grid {
		color-scheme: light;
	}
	:global([data-theme='dark']) .data-grid {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .data-grid {
		color-scheme: light;
	}

	input,
	button {
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--line);
		border-radius: 0.5rem;
		background: var(--paper);
		color: inherit;
		font: inherit;
	}
	input {
		box-sizing: border-box;
		width: min(100%, 24rem);
		margin-bottom: 0.75rem;
	}
	button {
		cursor: pointer;
	}
	:is(input, button):focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.scroller {
		overflow-x: auto;
		border: 1px solid var(--line);
		border-radius: 0.75rem;
		background: var(--paper);
	}
	table {
		width: 100%;
		border-collapse: collapse;
	}
	th,
	td {
		padding: 0.6rem 0.75rem;
		text-align: start;
	}
	td:is(.number, .date) {
		white-space: nowrap;
	}
	.number {
		text-align: end;
		font-variant-numeric: tabular-nums; /* Every digit is as wide as the next, so they line up. */
	}
	th button {
		padding: 0;
		border: 0;
		background: none;
		font-weight: 700;
		white-space: nowrap;
	}
	th[aria-sort] button {
		color: var(--accent);
	}
	tbody tr:nth-child(odd) {
		background: var(--faint);
	}
	/* Only with a mouse. On a phone, it would stay coloured in after a tap. */
	@media (hover: hover) {
		tbody tr:hover {
			background: color-mix(in srgb, var(--accent) 18%, var(--paper));
		}
	}

	.pages {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
		margin-top: 0.75rem;
	}
	[aria-disabled='true'] {
		opacity: 0.5;
		cursor: default;
	}

	/* When it's narrow, each row is a card. The headings become a row of buttons for sorting. */
	@container (width < 36em) {
		table,
		tbody,
		td {
			display: block;
		}
		thead tr {
			display: flex;
			flex-wrap: wrap;
		}
		tbody tr {
			display: block;
			padding: 0.5rem 0;
			border-top: 1px solid var(--line);
		}
		td:is(td, .number, .date) {
			padding-block: 0.2rem;
			overflow-wrap: anywhere;
			white-space: normal;
			text-align: start;
		}
		td[data-heading]::before {
			content: attr(data-heading) ': ';
			content: attr(data-heading) ': ' / ''; /* Screen readers already say the heading. */
			font-weight: 700;
		}
		/* The first one is the card's title. */
		td[data-heading]:first-child {
			font-size: 1.15em;
			font-weight: 700;
		}
		td[data-heading]:first-child::before {
			content: none;
		}
	}
</style>
