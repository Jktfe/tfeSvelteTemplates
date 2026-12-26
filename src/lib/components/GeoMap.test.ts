import { render, fireEvent } from '@testing-library/svelte';
import { expect, it, vi } from 'vitest';
import type { FeatureCollection } from 'geojson';
import GeoMap from './GeoMap.svelte';

const geojson: FeatureCollection = {
	type: 'FeatureCollection',
	features: [0, 1, 2].map(i => ({
		type: 'Feature', id: i + 10, properties: { code: i, town: ['East', 'Middle', 'West'][i] },
		geometry: { type: 'Polygon', coordinates: [[[i,0],[i+1,0],[i+1,1],[i,1],[i,0]]] }
	}))
};
const data = [
	{ id: '0', name: 'East', long: 2, lat: 1, value: 0 },
	{ id: '1', name: 'Middle', long: 1, lat: 1, value: 4 },
	{ id: '2', name: 'West', long: 0, lat: 0, value: 16 }
];

it('uses the supplied codes, matches numeric zero and ignores unrelated numbers', () => {
	const { container, getByRole } = render(GeoMap, {
		geojson, idField: 'code', nameField: 'town', data: [...data.slice(0,2), { id: 'x', value: 200 }]
	});
	expect(getByRole('button', { name: 'East 0' })).toBeTruthy();
	expect(getByRole('button', { name: 'West No data' })).toBeTruthy();
	expect(container.querySelectorAll('.missing')).toHaveLength(1);
	expect(container.querySelector('.key')?.textContent?.trim()).toMatch(/^0\s+4/);
});

it('fits counterclockwise outlines without changing the original points', () => {
	const before = JSON.stringify(geojson);
	const { container } = render(GeoMap, { geojson, data });
	const paths = [...container.querySelectorAll('.missing')].map(el => el.getAttribute('d'));
	expect(paths).toHaveLength(3);
	expect(paths[0]).toContain('M30,');
	expect(paths[2]).toContain('370,');
	expect(JSON.stringify(geojson)).toBe(before);
});

for (const mode of ['bubbles','spikes'] as const) {
	it(mode + ' uses area or height in proportion to value', () => {
		const { container } = render(GeoMap, { mode, data });
		const marks = [...container.querySelectorAll('.mark')];
		expect(marks).toHaveLength(2);
		if (mode === 'bubbles') {
			expect(marks.map(m => m.getAttribute('r'))).toEqual(['24','12']);
		} else {
			expect(marks.map(m => m.getAttribute('d'))).toEqual(['M-6,0 L0,-18 L6,0 Z','M-6,0 L0,-72 L6,0 Z']);
		}
	});

	it(mode + ' keeps selection by ID across live changes', async () => {
		const onSelect = vi.fn();
		const { getByRole, container, rerender } = render(GeoMap, { mode, data, onSelect });
		await fireEvent.click(container.querySelector('[data-place="2"] .mark')!);
		expect(onSelect).toHaveBeenCalledWith(data[2]);
		await rerender({ mode, data: [...data].reverse(), onSelect });
		expect(getByRole('button', { name: 'West 16' }).getAttribute('aria-pressed')).toBe('true');
		await fireEvent.click(getByRole('button', { name: 'East 0' }));
		expect(getByRole('status').textContent).toContain('East · 0');
		expect(onSelect).toHaveBeenCalledTimes(2);
	});

	it.each([0, null, NaN, -1, 5])(mode + ' shows one point with value %s', value => {
		const { container, getByRole } = render(GeoMap, { mode, data: [{ ...data[0], value }] });
		expect(container.querySelector('g')?.getAttribute('transform')).toBe('translate(200,200)');
		expect(getByRole('button').textContent).toContain(Number.isFinite(value) ? String(value) : 'No data');
	});
}
it('renders an empty state without outlines', () => {
	expect(render(GeoMap, { data: [] }).getByText('No places to show')).toBeTruthy();
});
it('formats the list, scale and selection but leaves missing values alone', async () => {
	const { container, getByRole } = render(GeoMap, {
		geojson, idField: 'code', nameField: 'town',
		data: [{ id: 0, value: 5634000 }, { id: 1, value: 0 }],
		format: (n: number) => '£' + n.toLocaleString('en-GB')
	});
	await fireEvent.click(getByRole('button', { name: 'East £5,634,000' }));
	expect(getByRole('status').textContent).toContain('£5,634,000');
	expect(getByRole('button', { name: 'West No data' })).toBeTruthy();
	expect(container.querySelector('.key')?.textContent).toMatch(/£0\s+£5,634,000/);
});

it('keeps negative numbers and extra row fields when choosing a region', async () => {
	const onSelect = vi.fn();
	const row = { id: '0', value: -8, note: 'cold' };
	const { container, getByRole } = render(GeoMap, {
		geojson, idField: 'code', nameField: 'town', data: [row], onSelect
	});
	await fireEvent.click(getByRole('button', { name: 'East -8' }));
	expect(getByRole('status').textContent).toContain('-8');
	expect(container.querySelector('.key')?.textContent).toContain('below zero');
	expect(onSelect).toHaveBeenCalledWith({ ...row, name: 'East' });
});

it('names unmatched and duplicate codes in one warning', () => {
	const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
	try {
		render(GeoMap, { geojson, data: [data[0], data[0], { id: 'missing', value: 4 }] });
		expect(warn).toHaveBeenCalledTimes(1);
		expect(warn.mock.calls[0][0]).toMatch(/duplicate.*0.*missing/i);
	} finally { warn.mockRestore(); }
});

it('suggests point mode when no boundaries were supplied', () => {
	const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
	try {
		render(GeoMap, { data });
		expect(warn).toHaveBeenCalledWith(expect.stringContaining('mode="bubbles"'));
	} finally { warn.mockRestore(); }
});

it('keeps the boundary name when the supplied name is undefined', () => {
	const { getByRole } = render(GeoMap, {
		geojson, idField: 'code', nameField: 'town', data: [{ id: 0, name: undefined, value: 7 }]
	});
	expect(getByRole('button', {name: 'East 7'})).toBeTruthy();
});
