import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DataGridAdvanced, { type DataGridAdvancedColumn } from './DataGridAdvanced.svelte';

/*
 * These tests have no screen, so SVAR only draws the first column or two.
 * Sorting, days, phones and thousands of rows are tested in tests/datagridadvanced.spec.ts.
 */
const price: DataGridAdvancedColumn = { id: 'price', header: 'Price', type: 'number', formatter: (value) => `£${value}` };
const name: DataGridAdvancedColumn = { id: 'name', header: 'Name' };
const makeData = () => [
	{ id: 'a', name: 'Lamp', price: 100 },
	{ id: 'b', name: 'Haunted lamp', price: 9 },
	{ id: 'c', name: '=1+1', price: -5 }
];

async function setup(props: Record<string, unknown> = {}) {
	const result = render(DataGridAdvanced, { data: makeData(), columns: [name, price], label: 'Shop', ...props } as never);
	await waitFor(() => expect(cell('a', firstColumn(props))).toBeTruthy());
	return result;
}
const firstColumn = (props: Record<string, any>) => (props.selectable ? '$ticked' : (props.columns?.[0].id ?? 'name'));
// Newer versions of SVAR put a colon in front of any id that's text.
const cell = (row: string, column: string) =>
	document.querySelector<HTMLElement>(`:is([data-row-id="${row}"], [data-row-id=":${row}"]):is([data-col-id="${column}"], [data-col-id=":${column}"])`);
const words = (row: string, column = 'name') => cell(row, column)?.textContent?.trim();
const status = () => screen.getByRole('status').textContent;

async function type(row: string, column: string, text: string) {
	await fireEvent.click(cell(row, column)!);
	await fireEvent.click(cell(row, column)!);
	const input = await waitFor(() => document.querySelector<HTMLInputElement>('.wx-editor input')!);
	await fireEvent.input(input, { target: { value: text } });
	await fireEvent.keyDown(input, { key: 'Enter' });
}

describe('DataGridAdvanced', () => {
	it('never asks SVAR’s website for fonts', async () => {
		await setup();
		expect(document.head.innerHTML).not.toContain('svar.dev');
	});

	it('finds the words people can see', async () => {
		await setup();
		await fireEvent.input(screen.getByRole('searchbox', { name: 'Search: Shop' }), { target: { value: '£9' } });
		await waitFor(() => expect(status()).toBe('1 found'));
		expect(words('b')).toBe('Haunted lamp');
		expect(cell('a', 'name')).toBeNull();
	});

	it('searches again when your page changes the rows', async () => {
		const { rerender } = await setup();
		await fireEvent.input(screen.getByRole('searchbox'), { target: { value: 'lamp' } });
		await waitFor(() => expect(status()).toBe('2 found'));
		await rerender({ data: [...makeData(), { id: 'd', name: 'Third lamp', price: 1 }] } as never);
		await waitFor(() => expect(status()).toBe('3 found'));
	});
});

describe('changing a cell', () => {
	it('tells your page, and shows anything else that you changed', async () => {
		const onCellEdit = vi.fn(async () => ({ name: 'LANTERN' }));
		const data = makeData();
		await setup({ data, editable: true, onCellEdit });
		await type('a', 'name', 'Lantern');
		expect(onCellEdit).toHaveBeenCalledWith({
			id: 'a',
			column: 'name',
			value: 'Lantern',
			previousValue: 'Lamp',
			row: { id: 'a', name: 'Lantern', price: 100 }
		});
		await waitFor(() => expect(status()).toBe('Saved Name.'));
		expect(words('a')).toBe('LANTERN');
		expect(data).toEqual(makeData()); // Your own list hasn't changed.
	});

	it('puts it back if you can’t save it, and says why', async () => {
		await setup({ editable: true, onCellEdit: () => Promise.reject(new Error('The lamp said no.')) });
		await type('a', 'name', 'Lantern');
		await waitFor(() => expect(status()).toBe('Couldn’t save Name. The lamp said no.'));
		expect(words('a')).toBe('Lamp');
	});

	describe('changing the same cell again before the first change is saved', () => {
		/** Saves that wait for us to answer them, in the order they were asked for. */
		function slowSaves() {
			const asked: { value: unknown; previousValue: unknown; yes: (more?: object) => void; no: () => void }[] = [];
			const onCellEdit = ({ value, previousValue }: { value: unknown; previousValue: unknown }) =>
				new Promise<object | void>((resolve, reject) =>
					asked.push({ value, previousValue, yes: resolve, no: () => reject(new Error('No.')) })
				);
			return { asked, onCellEdit };
		}
		const answer = async (asked: ReturnType<typeof slowSaves>['asked'], i: number, reply: 'yes' | 'no') => {
			await waitFor(() => expect(asked.length).toBeGreaterThan(i));
			asked[i][reply]();
			await waitFor(() => expect(status()).toMatch(/^(Saved|Couldn’t)/));
			await new Promise((done) => setTimeout(done));
		};

		it.each([
			['no', 'no', 'Lamp'],
			['no', 'yes', 'Second'],
			['yes', 'no', 'First'],
			['yes', 'yes', 'Second']
		] as const)('first %s, second %s: it shows %s', async (first, second, shown) => {
			const { asked, onCellEdit } = slowSaves();
			await setup({ editable: true, onCellEdit });
			await type('a', 'name', 'First');
			await type('a', 'name', 'Second');
			expect(words('a')).toBe('Second');
			await answer(asked, 0, first);
			expect(words('a')).toBe('Second'); // Still waiting to hear about this one.
			await answer(asked, 1, second);
			expect(words('a')).toBe(shown);
			expect(asked[1].previousValue).toBe(first === 'yes' ? 'First' : 'Lamp');
		});

		it('asks one at a time, so the answers can’t come back in the wrong order', async () => {
			const { asked, onCellEdit } = slowSaves();
			await setup({ editable: true, onCellEdit });
			await type('a', 'name', 'First');
			await type('a', 'name', 'Second');
			await type('b', 'name', 'Another row');
			expect(asked.map((save) => save.value)).toEqual(['First', 'Another row']); // Other rows needn't wait.
			await answer(asked, 0, 'yes');
			await waitFor(() => expect(asked[2]?.value).toBe('Second'));
		});

		it('copes with somebody changing their mind back again', async () => {
			const { asked, onCellEdit } = slowSaves();
			await setup({ editable: true, onCellEdit });
			for (const name of ['First', 'Second', 'First']) await type('a', 'name', name);
			await answer(asked, 0, 'no');
			await answer(asked, 1, 'no');
			await answer(asked, 2, 'yes');
			expect(words('a')).toBe('First');
		});

		it('doesn’t let an old answer write over a newer change', async () => {
			const { asked, onCellEdit } = slowSaves();
			await setup({ editable: true, onCellEdit });
			await type('a', 'name', 'first');
			await type('a', 'name', 'Second');
			asked[0].yes({ name: 'First', price: 5 });
			await waitFor(() => expect(words('a', 'price')).toBe('£5'));
			expect(words('a')).toBe('Second');
			await answer(asked, 1, 'no');
			expect(words('a')).toBe('First');
		});
	});

	it('keeps a refusal on show until the next change', async () => {
		let answer!: () => void;
		const typedThemAll = new Promise<void>((done) => (answer = done));
		const onCellEdit = async ({ column, value }: { column: string; value: unknown }) => {
			await typedThemAll;
			if (column === 'price') throw new Error(`Not for £${value}.`);
		};
		await setup({ editable: true, onCellEdit });
		await type('a', 'name', 'First');
		await type('a', 'price', '3');
		await type('a', 'price', '2');
		await type('a', 'name', 'Second');
		answer();
		await waitFor(() => expect(screen.getByRole('region').getAttribute('aria-busy')).toBe('false'));
		expect(status()).toBe('Couldn’t save Price. Not for £3. Couldn’t save Price. Not for £2.');
		await type('a', 'name', 'Third');
		await waitFor(() => expect(status()).toBe('Saved Name.'));
	});

	it('turns £1,250 into a number, and refuses words', async () => {
		const onCellEdit = vi.fn();
		await setup({ columns: [price, name], editable: true, onCellEdit });
		await type('a', 'price', '£1,250');
		await waitFor(() => expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ value: 1250, previousValue: 100 })));
		await type('b', 'price', 'lots');
		expect(status()).toBe('Price needs to be a number.');
		expect(words('b', 'price')).toBe('£9');
		expect(onCellEdit).toHaveBeenCalledTimes(1);
	});

	it('saves nothing if they only had a look', async () => {
		const onCellEdit = vi.fn();
		await setup({ editable: true, onCellEdit });
		await type('a', 'name', 'Lamp');
		expect(onCellEdit).not.toHaveBeenCalled();
	});

	it('only opens the cells you allow', async () => {
		await setup({ columns: [{ ...name, editable: false }], editable: true });
		await fireEvent.click(cell('a', 'name')!);
		await fireEvent.click(cell('a', 'name')!);
		expect(document.querySelector('.wx-editor')).toBeNull();
	});
});

describe('ticking and deleting', () => {
	beforeEach(() => void vi.stubGlobal('confirm', vi.fn(() => true)));
	afterEach(() => void vi.unstubAllGlobals());

	const tick = (row: string) => fireEvent.click(cell(row, '$ticked')!);
	const remove = (count: number) => fireEvent.click(screen.getByRole('button', { name: `Delete ${count}` }));

	it('ticks with a click or the space bar, and deletes', async () => {
		const onDelete = vi.fn();
		const onSelectionChange = vi.fn();
		await setup({ selectable: true, onDelete, onSelectionChange });
		await tick('a');
		await fireEvent.keyDown(cell('b', '$ticked')!, { key: ' ' });
		expect(onSelectionChange).toHaveBeenLastCalledWith(['a', 'b']);
		await tick('a');
		await remove(1);
		await waitFor(() => expect(status()).toBe('Deleted 1 row.'));
		expect(onDelete).toHaveBeenCalledWith(['b']);
		expect(cell('b', '$ticked')).toBeNull();
		expect(onSelectionChange).toHaveBeenLastCalledWith([]);
	});

	it('leaves them if you say no, or if your page can’t delete them', async () => {
		const onDelete = vi.fn(() => Promise.reject(new Error('It’s staying.')));
		await setup({ selectable: true, onDelete });
		await tick('a');
		vi.mocked(confirm).mockReturnValueOnce(false);
		await remove(1);
		expect(onDelete).not.toHaveBeenCalled();
		await remove(1);
		await waitFor(() => expect(status()).toBe('Couldn’t delete 1 row. It’s staying.'));
		expect(cell('a', '$ticked')?.textContent?.trim()).toBe('☑');
	});

	it('forgets a tick when your page takes the row away', async () => {
		const { rerender } = await setup({ selectable: true, onDelete: vi.fn() });
		await tick('a');
		await rerender({ data: makeData().slice(1) } as never);
		await waitFor(() => expect(screen.queryByRole('button', { name: /Delete/ })).toBeNull());
		expect(cell('c', '$ticked')).toBeTruthy();
	});
});

describe('downloading', () => {
	it('gives Excel the values, and never a formula', async () => {
		let file: Blob | undefined;
		vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: (blob: Blob) => ((file = blob), 'blob:x'), revokeObjectURL: () => {} }));
		vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
		const data = [...makeData(), { id: 'd', name: 'x;=1+1;y', price: 2 }];
		await setup({ data, exportable: true });
		await fireEvent.click(screen.getByRole('button', { name: 'Download' }));
		expect((await file!.text()).replace('\ufeff', '')).toBe(`"Name","Price"\n"Lamp","100"\n"Haunted lamp","9"\n"'=1+1","-5"\n"x;'=1+1;y","2"`);
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});
});
