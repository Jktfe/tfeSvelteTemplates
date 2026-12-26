<!--
  DataGridAdvanced — a table for thousands of rows, which people can also edit.

  Press a cell twice to change it, or press Enter on it. Your page saves the
  change, and if that fails, the cell goes back to how it was. People can also
  search, sort, tick rows, delete them, and download them as a spreadsheet.

  SVAR Grid does the hard part: it only draws the rows you can see.
  For a few hundred rows that nobody needs to edit, use DataGridBasic instead.

  Install: @svar-ui/svelte-grid
  Start with:
    <DataGridAdvanced {data} {columns} label="Guests" editable onCellEdit={save} />
-->
<script lang="ts" module>
	export type DataGridRowId = string | number;

	export interface DataGridAdvancedColumn {
		/** Which part of each row to show. 'name' shows row.name. */
		id: string;
		header: string;
		/** A 'date' is a day, written as '2026-06-20'. */
		type?: 'text' | 'number' | 'date';
		/** Turns a value into the words people see, such as 'Out sick' for 'sick'. */
		formatter?: (value: any, row?: any) => string;
		sortable?: boolean;
		/** False stops people changing this column. */
		editable?: boolean;
		/** The only things people can choose from when they edit it. */
		options?: readonly string[];
		/** In pixels. Leave it out, and the column shares the room that's left. */
		width?: number;
		/** Returns a CSS class for each cell. Write its styles in your app's global CSS. */
		cellClass?: (value: any, row?: any) => string;
	}

	/** One change to one cell. */
	export interface DataGridCellEdit<T> {
		id: DataGridRowId;
		column: string;
		value: unknown;
		previousValue: unknown;
		/** The whole row, with the change in it. */
		row: T;
	}

	export interface DataGridAdvancedProps<T> {
		/** Every row needs an id of its own. */
		data: T[];
		columns: DataGridAdvancedColumn[];
		/** What the table is about. Screen readers say it. */
		label?: string;
		height?: string;
		searchable?: boolean;
		editable?: boolean;
		/** Adds a column of boxes to tick. */
		selectable?: boolean;
		/** Adds a button that downloads the rows people can see. */
		exportable?: boolean;
		/** What to call the download. */
		filename?: string;
		/** Save a change here. If you throw an error, the cell goes back. Return anything else that changed. */
		onCellEdit?: (edit: DataGridCellEdit<T>) => void | Partial<T> | Promise<void | Partial<T>>;
		/** Delete the ticked rows here. If you throw an error, they stay. It needs `selectable`. */
		onDelete?: (ids: DataGridRowId[]) => void | Promise<void>;
		/** Called with the ids of the ticked rows. */
		onSelectionChange?: (ids: DataGridRowId[]) => void;
	}
</script>

<script lang="ts" generics="T extends { id: DataGridRowId }">
	import { onMount } from 'svelte';
	import { SvelteMap, SvelteSet } from 'svelte/reactivity';
	import { Grid, Willow, type IApi, type IColumnConfig } from '@svar-ui/svelte-grid';

	let {
		data,
		columns,
		label = 'Table',
		height = '600px',
		searchable = true,
		editable = false,
		selectable = false,
		exportable = false,
		filename = 'data',
		onCellEdit,
		onDelete,
		onSelectionChange
	}: DataGridAdvancedProps<T> = $props();

	type Row = T & Record<string, any>;

	let grid = $state.raw<IApi>(); // SVAR's controls. It looks after the rows once it has them.
	let search = $state('');
	let found = $state(0);
	let saving = $state(0);
	let message = $state('');
	const ticked = new SvelteSet<DataGridRowId>();

	// SVAR only works in a browser, so the server leaves a space of the same size.
	let ready = $state(false);
	onMount(() => {
		ready = true;
	});

	// Some columns stay put as you scroll sideways, but a phone hasn't the room for any. If SVAR got
	// this as a prop, it would forget the sorting every time the width changed.
	let width = $state(0);
	const fixed = $derived(width <= 600 ? 0 : selectable ? 2 : 1);
	$effect(() => {
		grid?.getStores().data.setState({ split: { left: fixed } });
	});

	// Our own copy, so that editing never changes your list.
	const rows = $derived(data.map((row) => ({ ...row }) as Row));

	// ---- Words ----

	const days = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
	const alphabet = new Intl.Collator('en-GB', { numeric: true }); // Puts Room 9 before Room 10.

	/** The words people see in a cell. */
	function words(row: Row, column: DataGridAdvancedColumn): string {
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

	// ---- What SVAR needs to know about each column ----

	const gridColumns = $derived.by(() => {
		const all = columns.map((column) => {
			const { id, header, type, options, width } = column;
			return {
				id,
				header,
				width: width ?? 140,
				flexgrow: width ? undefined : 1,
				template: (_value: unknown, row: unknown) => words(row as Row, column),
				options: options?.map((option) => ({ id: option, label: option })),
				editor:
					!editable || column.editable === false ? undefined : options ? 'richselect' : 'text',
				// Sorting looks at the real values, so £9 comes before £10, and May comes before June.
				sort:
					column.sortable !== false &&
					((a: any, b: any) =>
						type === 'number' ? Number(a[id] ?? -Infinity) - Number(b[id] ?? -Infinity) : alphabet.compare(a[id] ?? '', b[id] ?? ''))
			} as IColumnConfig;
		});
		if (!selectable) return all;
		const boxes = { id: '$ticked', header: '✓', width: 48, template: (_: unknown, row: any) => (ticked.has(row.id) ? '☑' : '☐') };
		return [boxes, ...all];
	});

	function start(api: IApi) {
		grid = api;
		// SVAR tells us what somebody typed. We decide whether to keep it, so it shouldn't.
		api.intercept('update-cell', ({ id, column, value }) => {
			save(id, String(column), value);
			return false;
		});
	}

	// ---- Searching: it looks at the words people can see ----

	// Working out the words for thousands of rows is slow, so remember them until a row changes.
	const remembered = $derived(columns && new WeakMap<object, string>());
	function matches(row: any, wanted: string) {
		let all = remembered.get(row);
		if (all === undefined) {
			all = columns.map((column) => words(row, column)).join('\n').toLowerCase();
			remembered.set(row, all);
		}
		return all.includes(wanted);
	}

	$effect(() => {
		if (!grid || !rows) return; // New rows need searching again.
		const wanted = search.trim().toLowerCase();
		grid.exec('filter-rows', wanted ? { filter: (row: any) => matches(row, wanted) } : {});
		count();
	});

	function count() {
		found = grid!.getState().flatData.length;
	}

	// ---- Editing ----

	/** SVAR has just opened a text box. The browser can make it a better one, such as a calendar for a day. */
	function prepare({ target }: FocusEvent) {
		if (!(target instanceof HTMLInputElement)) return;
		const column = columns.find(({ id }) => id === grid!.getState().editor?.column);
		if (column?.type === 'date') target.type = 'date';
		if (column?.type === 'number') target.inputMode = 'decimal';
	}

	/** What we couldn't do. It stays until the person does something else, so that good news can't hide it. */
	let refusals: string[] = [];
	function refuse(why: string) {
		if (!refusals.includes(why)) refusals.push(why);
		message = refusals.join(' ');
	}
	function say(words: string) {
		refusals = [];
		message = words;
	}

	/** Changes a row on screen, and in our copy. */
	function change(id: DataGridRowId, changes: object) {
		const row = rows.find((row) => row.id === id);
		if (!row) return; // Somebody deleted it while it was saving.
		Object.assign(row, changes);
		grid!.exec('update-row', { id, row: changes });
	}

	// Rows with changes that aren't saved yet: what was really saved, and what's still to go.
	const unsaved = new SvelteMap<DataGridRowId, { saved: Record<string, any>; edits: [key: string, value: any][] }>();

	async function save(id: DataGridRowId, key: string, value: any) {
		const row = rows.find((row) => row.id === id);
		const column = columns.find((column) => column.id === key);
		if (!row || !column) return;

		if (column.type === 'number') {
			const text = String(value).replace(/[£$€,\s]/g, '');
			value = Number(text);
			if (!text || isNaN(value)) {
				say('');
				refuse(`${column.header} needs to be a number.`);
				return;
			}
		}
		if (value === (row[key] ?? '')) return; // They looked, and changed nothing.

		const { saved, edits } = unsaved.get(id) ?? { saved: {}, edits: [] };
		unsaved.set(id, { saved, edits });
		if (!(key in saved)) saved[key] = row[key];
		edits.push([key, value]);
		change(id, { [key]: value }); // Show it straight away.
		say('Saving…');
		if (edits.length === 1) send(id, saved, edits); // Otherwise it's already sending, and will get to this one.
	}

	/** Saves a row's changes one at a time, so that the answers can't come back in the wrong order. */
	async function send(id: DataGridRowId, saved: Record<string, any>, edits: [key: string, value: any][]) {
		saving++;
		while (edits.length) {
			const row = rows.find((row) => row.id === id);
			if (!row) break; // Somebody deleted it.
			const [key, value] = edits[0];
			const header = columns.find((column) => column.id === key)?.header;
			let more: object | void = undefined;
			try {
				more = await onCellEdit?.({ id, column: key, value, previousValue: saved[key], row: { ...row, ...saved, [key]: value } });
				Object.assign(saved, { [key]: value }, more);
				if (!refusals.length) message = `Saved ${header}.`;
			} catch (error) {
				refuse(`Couldn’t save ${header}. ${error instanceof Error ? error.message : ''}`);
			}
			edits.shift();
			// Show what's really saved, with any newer changes on top.
			change(id, { ...more, [key]: saved[key], ...Object.fromEntries(edits) });
		}
		unsaved.delete(id);
		saving--;
	}

	// ---- Pressing cells, ticking and deleting ----

	let lastPressed: Element | null = null;

	/** The ticked rows, leaving out any that your page has taken away since. */
	const tickedIds = $derived(rows.filter((row) => ticked.has(row.id)).map((row) => row.id));

	/** Runs for a click or a key anywhere in the table. */
	function press(event: MouseEvent | KeyboardEvent) {
		const cell = (event.target as Element).closest<HTMLElement>('[data-row-id]');
		// Newer versions of SVAR put a colon in front of any id that's text.
		const rowId = cell?.dataset.rowId?.replace(/^:/, '');
		const column = cell?.dataset.colId?.replace(/^:/, '');
		const id = rows.find((row) => String(row.id) === rowId)?.id;
		if (id === undefined || !column) return;

		if (column === '$ticked') {
			if ('key' in event && event.key !== ' ') return;
			event.preventDefault(); // Space would scroll the table.
			if (!ticked.delete(id)) ticked.add(id);
			onSelectionChange?.(tickedIds);
		} else if ('key' in event) {
			if (event.key === 'Enter') grid!.exec('open-editor', { id, column });
		} else {
			// Phones have no double-click, so pressing the same cell twice opens it, however slowly.
			if (cell === lastPressed) grid!.exec('open-editor', { id, column });
			lastPressed = cell === lastPressed ? null : cell;
		}
	}

	async function remove() {
		const ids = tickedIds;
		const what = ids.length === 1 ? '1 row' : `${ids.length} rows`;
		if (!confirm(`Delete ${what}? You can’t undo this.`)) return;
		saving++;
		say('Deleting…');
		try {
			await onDelete?.(ids);
			for (const id of ids) {
				const index = rows.findIndex((row) => row.id === id);
				if (index >= 0) rows.splice(index, 1);
				grid!.exec('delete-row', { id });
			}
			ticked.clear();
			onSelectionChange?.([]);
			count();
			message = `Deleted ${what}.`;
		} catch (error) {
			refuse(`Couldn’t delete ${what}. ${error instanceof Error ? error.message : ''}`);
		}
		saving--;
	}

	// ---- Downloading: the rows people can see, in the order they see them ----

	function download() {
		function quote(value: unknown) {
			let text = String(value ?? '');
			// Excel runs words that start like a sum, so somebody could hide one in their name. A ' stops it.
			// In some countries it also starts a new cell after a semicolon, so we look there too.
			if (typeof value === 'string') text = text.replace(/(^|[;\t\r\n])(\s*[=+\-@])/g, "$1'$2");
			return `"${text.replaceAll('"', '""')}"`;
		}
		const lines = [
			columns.map((column) => quote(column.header)),
			...grid!.getState().flatData.map((row: any) => columns.map((column) => quote(row[column.id])))
		];
		const link = document.createElement('a');
		// The first character tells Excel that it's UTF-8, so é and £ look right.
		link.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv' }));
		link.download = `${filename}.csv`;
		link.click();
		URL.revokeObjectURL(link.href);
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<!-- data-wx-portal-root: newer versions of SVAR draw their lists at the end of the page, away from our colours.
     This keeps them in here. -->
<div
	class="data-grid"
	role="region"
	aria-label={label}
	aria-busy={saving > 0}
	data-wx-portal-root="true"
	style:height
	onclick={press}
	onkeydown={press}
>
	<div class="bar">
		{#if searchable}
			<input type="search" placeholder="Search" aria-label="Search: {label}" bind:value={search} oninput={() => say('')} />
		{/if}
		{#if exportable}
			<button type="button" onclick={download} disabled={!found}>Download</button>
		{/if}
		{#if onDelete && tickedIds.length}
			<button type="button" onclick={remove} disabled={saving > 0}>Delete {tickedIds.length}</button>
		{/if}
		<span role="status">{message || (search ? `${found.toLocaleString('en-GB')} found` : '')}</span>
	</div>

	<!-- SVAR opens a cell on a double-click. We do that ourselves, so stop it from doing it again. -->
	<div class="sheet" bind:clientWidth={width} onfocusin={prepare} ondblclickcapture={(event) => event.stopPropagation()}>
		{#if ready}
			<!-- Without fonts={false}, everybody who opens your page would download fonts from SVAR's website. -->
			<Willow fonts={false}>
				<Grid
					data={rows}
					columns={gridColumns}
					init={start}
					select={false}
					rowStyle={(row) => (ticked.has(row.id) ? 'ticked' : '')}
					cellStyle={(row, { id }) => {
						const column = columns.find((column) => column.id === id);
						return column?.cellClass?.(row[column.id], row) ?? '';
					}}
				/>
			</Willow>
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
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		width: 100%;
		min-width: 0;
		color: light-dark(#1f2937, #f9fafb);
		position: relative; /* So that SVAR's lists open next to their cell. */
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

	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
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
		flex: 1 1 min(12rem, 100%);
		min-width: 0;
		max-width: 24rem;
	}
	button {
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.5;
		cursor: default;
	}
	:is(input, button):focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.sheet {
		flex: 1;
		min-height: 0;
		contain: inline-size; /* Its columns are wide, and shouldn't make your page wide too. */
		overflow: hidden;
		border: 1px solid var(--line);
		border-radius: 0.75rem;
		background: var(--paper);
	}

	/* SVAR's own colours, swapped for ours. */
	.data-grid :global(.wx-willow-theme) {
		--wx-font-family: inherit;
		--wx-color-primary: var(--accent);
		--wx-color-primary-selected: var(--faint);
		--wx-color-font: currentColor;
		--wx-color-font-alt: currentColor;
		--wx-background: var(--paper);
		--wx-background-alt: var(--faint);
		--wx-background-hover: var(--faint);
		--wx-table-header-background: var(--paper);
		--wx-table-border: 1px solid color-mix(in srgb, var(--line) 40%, transparent);
		--wx-table-fixed-column-border: 1px solid var(--line);
		--wx-popup-border: 1px solid var(--line);
		--wx-table-editor-dropdown-border: 1px solid var(--line);
	}
	.sheet :global(.ticked .wx-cell) {
		background: color-mix(in srgb, var(--accent) 18%, var(--paper));
	}
	.sheet :global([data-col-id$='$ticked']) {
		font-size: 1.4em;
		cursor: pointer;
	}

	/* SVAR's arrows come from its website too, so these are ours. */
	.sheet :global(:is(.wxi-arrow-up, .wxi-arrow-down)) {
		font-style: normal;
	}
	.sheet :global(.wxi-arrow-up)::before {
		content: '↑';
	}
	.sheet :global(.wxi-arrow-down)::before {
		content: '↓';
	}
</style>
