import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import DataGridBasic, { type DataGridColumn } from './DataGridBasic.svelte';

const columns: DataGridColumn[] = [
	{ id: 'name', header: 'Name' },
	{ id: 'price', header: 'Price', type: 'number', formatter: (price) => `£${price}` },
	{ id: 'found', header: 'Found', type: 'date' },
	{ id: 'claim', header: 'Yours?', sortable: false }
];
// 1 June 2026 is a Monday and 5 June is a Friday, so sorting by the day's name would show.
const data = [
	{ id: 1, name: 'Room 10', price: 9, found: '2026-06-01' },
	{ id: 2, name: 'Room 9', price: 100, found: '2026-06-05' },
	{ id: 3, name: 'attic', price: 10, found: '1742-10-31' },
	{ id: 4, name: 'Bar', price: null, found: '' }
];

const setup = (props = {}) => render(DataGridBasic, { data, columns, label: 'Rooms', ...props });
const cells = (nth = 1) => [...document.querySelectorAll(`tbody td:nth-child(${nth})`)].map((cell) => cell.textContent?.trim());
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const search = (words: string) => fireEvent.input(screen.getByRole('searchbox'), { target: { value: words } });

describe('DataGridBasic', () => {
	it('is a real table, with real headings', () => {
		setup();
		expect(screen.getByRole('table', { name: 'Rooms' })).toBeTruthy();
		expect(screen.getAllByRole('columnheader')).toHaveLength(4);
		expect(cells(2)).toEqual(['£9', '£100', '£10', '']);
		expect(cells(3)).toEqual(['1 Jun 2026', '5 Jun 2026', '31 Oct 1742', '']);
	});

	it('sorts by the real value, with empty ones last both ways', async () => {
		setup();
		await press('Price');
		expect(screen.getByRole('columnheader', { name: 'Price' }).getAttribute('aria-sort')).toBe('ascending');
		expect(cells(2)).toEqual(['£9', '£10', '£100', '']);
		await press('Price');
		expect(screen.getByRole('columnheader', { name: 'Price' }).getAttribute('aria-sort')).toBe('descending');
		expect(cells(2)).toEqual(['£100', '£10', '£9', '']);

		await press('Found');
		expect(cells(3)).toEqual(['31 Oct 1742', '1 Jun 2026', '5 Jun 2026', '']);
		await press('Name');
		expect(cells()).toEqual(['attic', 'Bar', 'Room 9', 'Room 10']);
	});

	it('sorts Date objects by time, and never by the name of the day', async () => {
		setup({ data: data.slice(0, 3).map((row) => ({ ...row, found: new Date(`${row.found}T00:00`) })) });
		await press('Found');
		expect(cells(3)).toEqual(['31 Oct 1742', '1 Jun 2026', '5 Jun 2026']);
	});

	it('leaves your own list in the order you gave it', async () => {
		const mine = [...data];
		setup({ data: mine });
		await press('Name');
		expect(mine).toEqual(data);
	});

	it('has no button on a column that can’t be sorted', () => {
		setup();
		expect(screen.queryByRole('button', { name: 'Yours?' })).toBeNull();
	});

	it('finds the words you can see, and not the ones you can’t', async () => {
		setup();
		await search('31 oct');
		expect(cells()).toEqual(['attic']);
		expect(screen.getByRole('status').textContent).toContain('1 found');
		await search('£100');
		expect(cells()).toEqual(['Room 9']);
		await search('1742-10');
		expect(screen.getByText('Nothing matches that.')).toBeTruthy();
	});

	it('turns the pages, and goes back to the first after a search or a sort', async () => {
		const many = Array.from({ length: 23 }, (_, i) => ({ name: `Guest ${i + 1}` }));
		const { rerender } = setup({ data: many, columns: columns.slice(0, 1) });
		const status = () => screen.getByRole('status').textContent?.trim();
		expect(status()).toBe('1 to 10 of 23');
		await press('Previous'); // Already at the start.
		expect(status()).toBe('1 to 10 of 23');
		for (let i = 0; i < 3; i++) await press('Next'); // One more than there is.
		expect(status()).toBe('21 to 23 of 23');
		expect(cells()).toEqual(['Guest 21', 'Guest 22', 'Guest 23']);

		await rerender({ data: many.slice(0, 12) }); // The page we were on has gone.
		expect(status()).toBe('11 to 12 of 12');
		await press('Name');
		expect(status()).toBe('1 to 10 of 12');
		await press('Next');
		await search('guest');
		expect(status()).toBe('1 to 10 of 12');

		await rerender({ pageSize: 0 });
		expect(cells()).toHaveLength(12);
		expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
	});

	it('draws a cell your own way, and never turns your data into HTML', () => {
		const cell = createRawSnippet<[{ id: number }, DataGridColumn, string]>((row, column, words) => ({
			render: () => `<em>${row().id} ${column().id} ${words()}</em>`
		}));
		const { unmount } = setup({ cell });
		expect(cells(2)[0]).toBe('1 price £9');
		unmount();
		setup({ data: [{ name: '<img src=x onerror=alert(1)>' }] });
		expect(document.querySelector('td img')).toBeNull();
	});

	it('says so when there is nothing, and leaves out the search box if you ask', () => {
		setup({ data: [], searchable: false });
		expect(screen.getByText('Nothing here yet.')).toBeTruthy();
		expect(screen.queryByRole('searchbox')).toBeNull();
	});
});
