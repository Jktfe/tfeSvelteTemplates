import { render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BarChart, { type BarCategory } from './BarChart.svelte';

const series = [
	{ name: 'Pickle', colour: 'teal' },
	{ name: 'Toast', colour: 'orange' }
];
const categories = [
	{ label: 'Mon', values: { Pickle: 3, Toast: 5 } },
	{ label: 'Tue', values: { Pickle: 7, Toast: 2 } }
];
const show = (props = {}) => render(BarChart, { categories, series, ariaLabel: 'Trips', ...props }).container;
const one = (...numbers: number[]): BarCategory[] => numbers.map((n, i) => ({ label: `Day ${i}`, values: { Pickle: n } }));
const ticks = (root: HTMLElement) => [...root.querySelectorAll('.ticks span')].map((tick) => tick.textContent);
const heights = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('.bar')].map((bar) => parseFloat(bar.style.height));

afterEach(() => vi.restoreAllMocks());

describe('BarChart', () => {
	it('says each column once, with every name and number', () => {
		show();
		expect(screen.getByRole('img', { name: 'Mon: Pickle 3, Toast 5' })).toHaveAttribute('tabindex', '0');
		expect(screen.getAllByRole('img')).toHaveLength(2);
	});

	it('matches values by name, so their order does not matter', () => {
		show({ categories: [{ label: 'Mon', values: { Toast: 5, Pickle: 3 } }] });
		expect(screen.getByRole('img')).toHaveAccessibleName('Mon: Pickle 3, Toast 5');
	});

	it('has a table with every number', () => {
		show();
		const table = screen.getByRole('table', { name: 'Trips' });
		expect([...table.querySelectorAll('tr')].map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
			['', 'Pickle', 'Toast'],
			['Mon', '3', '5'],
			['Tue', '7', '2']
		]);
	});

	it.each([
		[[9], ['0', '2', '4', '6', '8', '10']],
		[[150], ['0', '50', '100', '150']],
		[[1250000], ['0', '500,000', '1,000,000', '1,500,000']],
		[[0.3], ['0', '0.1', '0.2', '0.3']],
		[[5, -8], ['-10', '-5', '0', '5']],
		[[-8], ['-8', '-6', '-4', '-2', '0']],
		[[0], ['0', '0.2', '0.4', '0.6', '0.8', '1']],
		[[], ['0', '0.2', '0.4', '0.6', '0.8', '1']]
	])('puts round numbers beside the lines for %j', (numbers, expected) => {
		expect(ticks(show({ categories: one(...numbers) }))).toEqual(expected);
	});

	it('makes each bar its share of the height', () => {
		expect(heights(show())).toEqual([37.5, 62.5, 87.5, 25]);
	});

	it('makes room for the tallest stack', () => {
		const root = show({ stacked: true });
		expect(ticks(root).at(-1)).toBe('10');
		expect(heights(root)).toEqual([30, 50, 70, 20]);
	});

	it('hangs minus numbers below the line', () => {
		const root = show({ categories: one(5, -10) });
		expect(root.querySelectorAll('.bar.down')).toHaveLength(1);
		expect(heights(root)[1]).toBeCloseTo(66.67, 1);
	});

	it('leaves minus numbers out of a stack, but not out of the table, and warns', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const root = show({ stacked: true, categories: [{ label: 'Mon', values: { Pickle: 3, Toast: -5 } }] });
		expect(root.querySelectorAll('.bar')).toHaveLength(1);
		expect(screen.getByRole('cell', { name: '-5' })).toBeInTheDocument();
		expect(warn).toHaveBeenCalledWith(expect.stringContaining('"Mon" is drawn without "Toast"'));
	});

	it('warns about a name that no series has', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		show({ categories: [{ label: 'Mon', values: { Pickel: 3 } }] });
		expect(warn).toHaveBeenCalledWith(expect.stringContaining('"Pickel"'));
	});

	it('shows a dash for a number that is missing', () => {
		const root = show({ categories: [{ label: 'Mon', values: { Pickle: null, Toast: NaN } }, { label: 'Tue', values: {} }] });
		expect(root.querySelectorAll('.bar')).toHaveLength(0);
		expect(screen.getAllByRole('cell', { name: '—' })).toHaveLength(4);
	});

	it('writes numbers your way everywhere', () => {
		const root = show({ format: (n: number) => `£${n}` });
		expect(ticks(root)[1]).toBe('£2');
		expect(root.querySelector('.number')).toHaveTextContent('£3');
		expect(screen.getByRole('cell', { name: '£7' })).toBeInTheDocument();
		expect(screen.getByRole('img', { name: 'Mon: Pickle £3, Toast £5' })).toBeInTheDocument();
	});

	it('keeps tiny numbers apart, and tidies up rounding', () => {
		const root = show({ categories: one(0.0012, 0.0007, 0.1 + 0.2) });
		expect([...root.querySelectorAll('.number')].map((n) => n.textContent)).toEqual(['0.0012', '0.0007', '0.3']);
	});

	it('only needs a key to the colours when there are two or more', () => {
		expect(show().querySelector('.legend')).toHaveTextContent('PickleToast');
		expect(show({ series: series.slice(0, 1), categories: one(1) }).querySelector('.legend')).toBeNull();
	});
});
