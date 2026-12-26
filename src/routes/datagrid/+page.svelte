<!--
	DataGrid demo page (TFE shell)

	Employee data comes from +page.server.ts (Neon, or the fallback constants).
	All persistence wiring for the editable grid lives HERE, not in the
	component: DataGridAdvanced only calls onCellEdit / onDelete, and this page
	decides that those mean "PUT/DELETE /datagrid/api". That keeps the
	component copy-paste portable and the demo behaviour intact — including
	the 403 the API returns for the read-only public demo account.
-->

<script lang="ts">
	import { onMount } from 'svelte';
	import DataGridAdvanced, {
		type DataGridAdvancedColumn,
		type DataGridCellEdit,
		type DataGridRowId
	} from '$lib/components/DataGridAdvanced.svelte';
	import DataGridBasic from '$lib/components/DataGridBasic.svelte';
	import DataGridFilters from '$lib/components/DataGridFilters.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import type { Employee } from '$lib/types';
	import type { DataGridColumn } from '$lib/components/DataGridBasic.svelte';
	import type { DataGridFilterValues } from '$lib/components/DataGridFilters.svelte';
	import {
		DEPARTMENT_OPTIONS,
		LOCATION_OPTIONS,
		POSITION_OPTIONS,
		STATUS_OPTIONS
	} from '$lib/constants';
	import { formatCurrency } from '$lib/dataGridFormatters';

	import { guestBook, MOODS, type Guest } from './guests';

	const shell = catalogShellPropsForSlug('/datagrid')!;

	let { data } = $props();

	// ------------------------------------------------------------
	// Column sets
	// ------------------------------------------------------------

	// Employee-specific knowledge (select options, which fields are editable)
	// belongs to the page, not the generic grid.
	const advancedColumns: DataGridAdvancedColumn[] = [
		{ id: 'firstName', header: 'First name' },
		{ id: 'lastName', header: 'Last name' },
		{ id: 'email', header: 'Email', width: 240 },
		{ id: 'department', header: 'Department', options: DEPARTMENT_OPTIONS },
		{ id: 'position', header: 'Position', width: 180, options: POSITION_OPTIONS },
		{ id: 'salary', header: 'Salary', type: 'number', formatter: formatCurrency },
		{ id: 'hireDate', header: 'Hired', type: 'date' },
		{ id: 'status', header: 'Status', options: STATUS_OPTIONS },
		{ id: 'location', header: 'Location', options: LOCATION_OPTIONS }
	];

	// ------------------------------------------------------------
	// Persistence for the editable DataGridAdvanced
	// ------------------------------------------------------------

	const READ_ONLY_MESSAGE = 'The public demo account is read-only — changes were not saved.';
	const SIGN_IN_MESSAGE = 'Sign in to save changes — they were not saved.';

	// The write API needs a session (401 when signed out), so anonymous
	// visitors get the in-memory behaviour rather than a wall of rollbacks.
	// The demo account still goes to the API so its 403 can be seen.
	const canPersist = $derived(data.usingDatabase && (data.isSignedIn || data.isDemoUser));

	let lastAction = $state<string | null>(null);
	let selectedCount = $state(0);

	interface ApiResult {
		success?: boolean;
		error?: string;
		message?: string;
		data?: Partial<Employee>;
		deletedCount?: number;
	}

	async function readApiResult(response: Response): Promise<ApiResult> {
		try {
			return (await response.json()) as ApiResult;
		} catch {
			return {};
		}
	}

	/** Turn an API failure into an Error the grid can show and roll back on. */
	function apiError(response: Response, body: ApiResult): Error {
		if (response.status === 403) return new Error(READ_ONLY_MESSAGE);
		if (response.status === 401) return new Error(SIGN_IN_MESSAGE);
		return new Error(body.error ?? body.message ?? `Request failed (${response.status})`);
	}

	async function persistEdit({ id, column, value }: DataGridCellEdit<Employee>): Promise<Partial<Employee> | void> {
		if (!canPersist) {
			// Without a database (or a session) the API can't save anything, so
			// keep the edit in memory and say so — the grid still behaves exactly
			// as it would.
			lastAction = `Edited ${column} on #${id} (in memory — ${data.usingDatabase ? 'sign in to save' : 'no database configured'})`;
			return;
		}

		const response = await fetch('/datagrid/api', {
			method: 'PUT',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ id, [column]: value })
		});
		const body = await readApiResult(response);
		if (!response.ok || !body.success) {
			lastAction = `Edit refused (${response.status}) — rolled back`;
			throw apiError(response, body);
		}

		lastAction = `Saved ${column} on #${id}`;
		return body.data;
	}

	async function persistDelete(ids: DataGridRowId[]): Promise<void> {
		if (!canPersist) {
			lastAction = `Deleted ${ids.length} row(s) (in memory — ${data.usingDatabase ? 'sign in to save' : 'no database configured'})`;
			return;
		}

		const response = await fetch(`/datagrid/api?ids=${ids.join(',')}`, { method: 'DELETE' });
		const body = await readApiResult(response);
		if (!response.ok || !body.success) {
			lastAction = `Delete refused (${response.status})`;
			throw apiError(response, body);
		}

		lastAction = `Deleted ${body.deletedCount ?? ids.length} row(s)`;
	}

	// ------------------------------------------------------------
	// Filters → DataGridAdvanced
	// ------------------------------------------------------------

	// The staff of a haunted hotel. Some of them have been there for a while.
	const ghosts = [
		{ name: 'Lady Agatha', job: 'Walks through walls', department: 'Haunting', status: 'working', salary: 84000, hired: '1742-10-31' },
		{ name: 'Sir Reginald', job: 'Looks for his head', department: 'Haunting', status: 'missing', salary: 61000, hired: '1689-03-02' },
		{ name: 'The Twins', job: 'Stand at the end of the corridor', department: 'Haunting', status: 'working', salary: 48000, hired: '1911-06-13' },
		{ name: 'Something in the Attic', job: 'Won’t say', department: 'Haunting', status: 'working', salary: 99000, hired: '1803-01-01' },
		{ name: 'The Countess', job: 'Opened a savings account in 1694', department: 'Haunting', status: 'asleep', salary: 2400000, hired: '1694-07-27' },
		{ name: 'Mrs Cold', job: 'Turns the heating down', department: 'Housekeeping', status: 'working', salary: 32000, hired: '1890-11-20' },
		{ name: 'The Towel Man', job: 'Makes the swans. Nobody asked', department: 'Housekeeping', status: 'on a break', salary: 27000, hired: '1987-08-09' },
		{ name: 'Gerald', job: 'Is a bat', department: 'Housekeeping', status: 'asleep', salary: 4000, hired: '2024-02-29' },
		{ name: 'Chef Boyle', job: 'Soup', department: 'Kitchen', status: 'working', salary: 45000, hired: '1926-04-01' },
		{ name: 'A Floating Knife', job: 'Vegetables', department: 'Kitchen', status: 'working', salary: 38000, hired: '1926-04-02' },
		{ name: 'Old Tom', job: 'Bangs the pipes at 3 a.m.', department: 'Repairs', status: 'asleep', salary: 29000, hired: '1854-07-18' },
		{ name: 'Priya', job: 'Reception. Alive, as far as we know', department: 'Reception', status: 'working', salary: 24000, hired: '2025-09-15' },
		{ name: 'The Bell', job: 'Rings by itself', department: 'Reception', status: 'on a break', salary: 12000, hired: '1799-12-31' }
	].map((ghost, id) => ({ id, ...ghost }));
	const ghostColumns: DataGridColumn[] = [
		{ id: 'name', header: 'Name' },
		{ id: 'job', header: 'Job' },
		{ id: 'department', header: 'Department' },
		{ id: 'status', header: 'Status' },
		{ id: 'salary', header: 'Salary', type: 'number', formatter: formatCurrency },
		{ id: 'hired', header: 'Hired', type: 'date' }
	];
	const departments = [...new Set(ghosts.map((ghost) => ghost.department))];
	const statuses = [...new Set(ghosts.map((ghost) => ghost.status))];

	let filters = $state<DataGridFilterValues>();

	// On a phone, start with it closed, so the ghosts are the first thing you see.
	let filtersOpen = $state(false);
	onMount(() => {
		filtersOpen = innerWidth > 700;
	});

	const found = $derived(
		ghosts.filter(
			(ghost) =>
				!filters ||
				((!filters.departments.length || filters.departments.includes(ghost.department)) &&
					(!filters.statuses.length || filters.statuses.includes(ghost.status)) &&
					ghost.salary >= filters.salaryMin &&
					ghost.salary <= filters.salaryMax &&
					(!filters.hireDateFrom || ghost.hired >= filters.hireDateFrom) &&
					(!filters.hireDateTo || ghost.hired <= filters.hireDateTo))
		)
	);

	const verdict = $derived.by(() => {
		if (!found.length) return 'Nobody. So who is that behind you?';
		if (found.length === ghosts.length) return `All ${ghosts.length} staff. Please don’t count them again. It upsets them.`;
		if (found.every((ghost) => ghost.status === 'missing')) return 'Just Sir Reginald. If you see a head, hand it in at reception.';
		if (found.length === 1) return `Just ${found[0].name}.`;
		return `${found.length} of ${ghosts.length} staff.`;
	});

	// The hotel's lost property. The cell snippet puts a real button in the last column.
	const lost = [
		{ id: 1, thing: 'A head, sir’s', where: 'The ice machine', found: '1974-08-12', reply: 'Please bring proof of neck.' },
		{ id: 2, thing: 'One slipper, left', where: 'Room 13', found: '2025-11-03', reply: 'The other one says it’s happier alone.' },
		{ id: 3, thing: 'Teeth, smiling', where: 'Room 9', found: '1931-02-27', reply: 'They’d like to meet you first.' },
		{ id: 4, thing: 'A suitcase, humming', where: 'Reception', found: '2026-06-20', reply: 'It says it’s never seen you before.' },
		{ id: 5, thing: 'Tuesday', where: 'Room 101', found: '1958-05-06', reply: 'That explains a lot. It’s yours.' }
	];
	const lostColumns: DataGridColumn[] = [
		{ id: 'thing', header: 'What' },
		{ id: 'where', header: 'Where' },
		{ id: 'found', header: 'Found', type: 'date' },
		{ id: 'claim', header: 'Yours?', sortable: false }
	];
	let answer = $state('');

	// The guest book. Some of these guests won't be told.
	const guests = guestBook();
	const stillHere = guests.filter((guest) => !guest.left).length;
	const guestColumns: DataGridAdvancedColumn[] = [
		{ id: 'name', header: 'Guest', width: 170 },
		{ id: 'room', header: 'Room', width: 110 },
		{ id: 'mood', header: 'Mood', options: MOODS },
		{ id: 'arrived', header: 'Arrived', type: 'date' },
		{ id: 'left', header: 'Left', type: 'date' },
		{ id: 'bill', header: 'Bill', type: 'number', formatter: formatCurrency }
	];

	const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

	async function saveGuest({ column, value, previousValue, row }: DataGridCellEdit<Guest>) {
		await wait(500); // As if it were going to a server.
		const ghost = row.arrived < '1950';
		if (column === 'left' && !previousValue && ghost) throw new Error(`${row.name} isn’t going anywhere.`);
		if (column === 'mood' && ghost) throw new Error(`${row.name} is still ${String(previousValue).toLowerCase()}. You can’t cheer up a ghost.`);
		if (column === 'bill' && Number(value) < Number(previousValue)) throw new Error('The hotel doesn’t do discounts.');
	}

	async function removeGuests(ids: DataGridRowId[]) {
		await wait(500);
		const ghost = guests.find((guest) => ids.includes(guest.id) && !guest.left);
		if (ghost) throw new Error(`${ghost.name} has been here since ${ghost.arrived.slice(0, 4)}, and is staying.`);
	}

	// The simplest table there is.
	const prices = [
		{ what: 'A room', price: 80 },
		{ what: 'A room with nobody else in it', price: 400 },
		{ what: 'Breakfast', price: 12 },
		{ what: 'Leaving', price: 9500 }
	];

	const codeExplanation =
		'DataGridBasic is a real HTML table. Searching looks at the words you can see, and sorting looks at the values behind them, so £9 comes before £10. When it’s narrow, CSS turns each row into a card. DataGridAdvanced wraps SVAR Grid, for thousands of rows and for changing what’s in the cells. It never talks to a server itself: your page saves each change, and if that fails, the cell goes back to how it was. Columns for the first one work in the second.';
</script>

<svelte:head>
	<title>DataGrid — TFE / Svelte Templates</title>
	<meta
		name="description"
		content="Two tables: a simple one that sorts, searches and turns into cards on a phone, and a big one for thousands of rows that people can edit."
	/>
</svelte:head>

<ComponentPageShell
	{...shell.props}
	{codeExplanation}
	tags={['Svelte 5', 'Data tables', 'Sort + filter', 'Inline editing', 'CSV export']}
>
	{#snippet demo()}
		<div class="dg-demo">
			<section class="dg-section">
				<h4>Who’s working at the haunted hotel?</h4>
				<p class="dg-hint">
					<code>DataGridFilters</code> says what you asked for, the page picks the rows, and
					<code>DataGridBasic</code> shows them. Press a heading to sort.
				</p>
				<div class="dg-stage dg-stage--filters">
					<DataGridFilters
						{departments}
						{statuses}
						salaryRange={{ min: 0, max: 100000 }}
						onFiltersChange={(next) => (filters = next)}
						bind:open={filtersOpen}
					/>
					<p class="verdict" role="status">{verdict}</p>
					<DataGridBasic data={found} columns={ghostColumns} label="Staff of the haunted hotel" pageSize={5} />
				</div>
			</section>

			<section class="dg-section">
				<h4>Lost property</h4>
				<p class="dg-hint">The <code>cell</code> snippet draws a cell your own way. Here, it puts a button in the last column.</p>
				<div class="dg-stage">
					<DataGridBasic data={lost} columns={lostColumns} label="Lost property">
						{#snippet cell(row, column, words)}
							{#if column.id === 'claim'}
								<button class="dg-claim" aria-label="{row.thing}: that’s mine" onclick={() => (answer = row.reply)}>That’s mine</button>
							{:else}
								{words}
							{/if}
						{/snippet}
					</DataGridBasic>
					<p class="verdict" role="status">{answer || 'Nobody has asked for any of it yet.'}</p>
				</div>
			</section>

			<section class="dg-section">
				<h4>Prices</h4>
				<p class="dg-hint">Four rows need no search box, so <code>searchable={'{false}'}</code> leaves it out.</p>
				<div class="dg-stage">
					<DataGridBasic
						data={prices}
						columns={[
							{ id: 'what', header: 'What' },
							{ id: 'price', header: 'Price', type: 'number', formatter: formatCurrency }
						]}
						label="Prices"
						searchable={false}
					/>
				</div>
			</section>

			<section class="dg-section">
				<h4>The guest book</h4>
				<p class="dg-hint">
					<code>DataGridAdvanced</code>, with 10,000 guests. {stillHere} of them never checked out. Press a cell twice to
					change it, and see what happens if you tell a ghost when to leave.
				</p>
				<div class="dg-stage">
					<DataGridAdvanced
						data={guests}
						columns={guestColumns}
						label="Guest book"
						height="30rem"
						editable
						selectable
						exportable
						filename="guests"
						onCellEdit={saveGuest}
						onDelete={removeGuests}
					/>
				</div>
			</section>

			<section class="dg-section">
				<h4>Saving to a real database</h4>
				<p class="dg-hint">
					The same table, with our sample staff. <code>onCellEdit</code> sends each change to this page’s own API, and if
					that says no, the cell goes back.
				</p>
				{#if data.isDemoUser}
					<p class="dg-notice" role="note">
						You're signed in as the public demo account, which is read-only. Edits and deletes are
						sent to the API, refused with a 403, and rolled back — exactly what a real app would do.
					</p>
				{:else if !data.usingDatabase}
					<p class="dg-notice" role="note">
						No database is configured, so edits and deletes are kept in memory for this visit.
					</p>
				{:else if !data.isSignedIn}
					<p class="dg-notice" role="note">
						Saving needs a signed-in account, so edits and deletes are kept in memory for this visit.
					</p>
				{/if}
				<div class="dg-stage">
					<DataGridAdvanced
						data={data.employees}
						columns={advancedColumns}
						editable
						selectable
						exportable
						height="30rem"
						label="Staff"
						filename="staff"
						onCellEdit={persistEdit}
						onDelete={persistDelete}
						onSelectionChange={(ids) => (selectedCount = ids.length)}
					/>
				</div>
				<p class="dg-state" aria-live="polite">
					Selected: <code>{selectedCount}</code>
					· Last action: <code>{lastAction ?? 'none yet'}</code>
				</p>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<h4 class="dg-api-heading">DataGridBasic</h4>
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>data</code></td><td><code>T[]</code></td><td>required</td><td>The rows.</td></tr>
				<tr><td><code>columns</code></td><td><code>DataGridColumn[]</code></td><td>required</td><td>Each has an <code>id</code> and a <code>header</code>, and can have a <code>type</code>, a <code>formatter</code> and <code>sortable: false</code>.</td></tr>
				<tr><td><code>label</code></td><td><code>string</code></td><td><code>'Table'</code></td><td>What the table is about. Screen readers say it.</td></tr>
				<tr><td><code>searchable</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Whether there's a search box.</td></tr>
				<tr><td><code>pageSize</code></td><td><code>number</code></td><td><code>10</code></td><td>How many rows to show at once. <code>0</code> shows them all.</td></tr>
				<tr><td><code>cell</code></td><td><code>Snippet&lt;[row, column, words]&gt;</code></td><td>none</td><td>Draws each cell your own way.</td></tr>
				<tr><td><code>--grid-color</code></td><td>CSS</td><td>blue</td><td>The colour. Set it on whatever the table is inside.</td></tr>
			</tbody>
		</table>

		<h4 class="dg-api-heading">DataGridAdvanced</h4>
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>data</code></td><td><code>T[]</code></td><td>required</td><td>The rows. Every one needs an <code>id</code> of its own.</td></tr>
				<tr><td><code>columns</code></td><td><code>DataGridAdvancedColumn[]</code></td><td>required</td><td>The same as DataGridBasic's, and they can also have <code>editable: false</code>, <code>options</code>, <code>width</code> and <code>cellClass</code>.</td></tr>
				<tr><td><code>label</code></td><td><code>string</code></td><td><code>'Table'</code></td><td>What the table is about. Screen readers say it.</td></tr>
				<tr><td><code>height</code></td><td><code>string</code></td><td><code>'600px'</code></td><td>How tall it is, with the search box.</td></tr>
				<tr><td><code>searchable</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Whether there's a search box.</td></tr>
				<tr><td><code>editable</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Lets people change cells.</td></tr>
				<tr><td><code>selectable</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Adds a column of boxes to tick.</td></tr>
				<tr><td><code>exportable</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Adds a button that downloads the rows people can see.</td></tr>
				<tr><td><code>filename</code></td><td><code>string</code></td><td><code>'data'</code></td><td>What to call the download.</td></tr>
				<tr><td><code>onCellEdit</code></td><td><code>(edit) =&gt; void | Partial&lt;T&gt; | Promise</code></td><td>none</td><td>Save a change here. Throw an error, and the cell goes back.</td></tr>
				<tr><td><code>onDelete</code></td><td><code>(ids) =&gt; void | Promise</code></td><td>none</td><td>Delete the ticked rows here. Throw an error, and they stay.</td></tr>
				<tr><td><code>onSelectionChange</code></td><td><code>(ids) =&gt; void</code></td><td>none</td><td>Called with the ids of the ticked rows.</td></tr>
				<tr><td><code>--grid-color</code></td><td>CSS</td><td>blue</td><td>The colour. Set it on whatever the table is inside.</td></tr>
			</tbody>
		</table>

		<h4 class="dg-api-heading">DataGridFilters</h4>
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>departments</code>, <code>statuses</code></td><td><code>string[]</code></td><td>none</td><td>What people can tick. With none, there's nothing to tick.</td></tr>
				<tr><td><code>salaryRange</code></td><td><code>{'{ min: number; max: number }'}</code></td><td><code>{'{ min: 30000, max: 150000 }'}</code></td><td>The lowest and highest salaries that the sliders reach.</td></tr>
				<tr><td><code>salaryStep</code></td><td><code>number</code></td><td><code>5000</code></td><td>How far one step of a slider goes.</td></tr>
				<tr><td><code>open</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Whether the panel is open. You can bind to it.</td></tr>
				<tr><td><code>onFiltersChange</code></td><td><code>(filters: DataGridFilterValues) =&gt; void</code></td><td>—</td><td>Gets the filters when the page loads, and each time they change.</td></tr>
				<tr><td><code>--filters-color</code></td><td>CSS</td><td>blue</td><td>The colour of the ticks and sliders. Set it on whatever the panel is inside.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.dg-demo {
		display: grid;
		gap: 28px;
	}
	.dg-section {
		display: grid;
		gap: 10px;
		min-width: 0;
	}
	.dg-section h4 {
		margin: 0;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
		color: var(--fg-1);
	}
	.dg-hint,
	.dg-state {
		margin: 0;
		font-size: 13px;
		color: var(--fg-2);
	}
	.dg-hint code,
	.dg-state code {
		font-family: var(--font-mono);
		font-size: 12px;
		background: var(--surface-2);
		padding: 1px 6px;
		border-radius: var(--r-1);
		color: var(--fg-1);
	}
	.verdict {
		margin: 0;
		font-size: 1.15rem;
		font-weight: 600;
		color: var(--fg-1);
	}
	.dg-notice {
		margin: 0;
		padding: 10px 14px;
		font-size: 13px;
		color: var(--fg-1);
		background: var(--surface-2);
		border: 1px solid var(--border);
		border-left: 3px solid var(--accent);
		border-radius: var(--r-2);
	}
	.dg-stage {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		padding: 18px;
		display: grid;
		gap: 12px;
		overflow-x: auto;
		min-width: 0;
	}
	.dg-stage--filters {
		grid-template-columns: minmax(0, 1fr);
	}
	.dg-api-heading {
		margin: 24px 0 8px;
		font-family: var(--font-mono);
		font-size: 12px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--fg-2);
	}
	.dg-api-heading:first-child {
		margin-top: 0;
	}
	.dg-claim {
		padding: 0.25rem 0.75rem;
		border: 1px solid currentColor;
		border-radius: 1rem;
		white-space: nowrap;
	}
	.dg-claim:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
</style>
