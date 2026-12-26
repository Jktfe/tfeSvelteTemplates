/**
 * DonutChart: the list, the sums and the awkward numbers.
 * Lighting, sizes and life without JavaScript need a real browser, so they are
 * tested in tests/donutchart.spec.ts.
 */

import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DonutChart from './DonutChart.svelte';

const slices = (...values: number[]) => values.map((value, i) => ({ label: `Slice ${i + 1}`, value, colour: '#7854d6' }));
const rows = () => screen.getAllByRole('listitem').map((li) => li.textContent!.replace(/\s+/g, ' ').trim());
const shares = () => [...document.querySelectorAll('.share')].map((el) => el.textContent);
const arcs = () => [...document.querySelectorAll('.slice')].map((el) => Number(el.getAttribute('stroke-dasharray')!.split(' ')[0]));

describe('DonutChart', () => {
	afterEach(() => vi.restoreAllMocks());

	it('is a named chart whose list says everything, once', () => {
		render(DonutChart, { data: slices(3, 1), ariaLabel: 'Where socks go' });
		expect(screen.getByRole('figure', { name: 'Where socks go' })).toBeTruthy();
		expect(rows()).toEqual(['Slice 1 3 75%', 'Slice 2 1 25%']);
		expect(document.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
		expect(document.querySelectorAll('button, [tabindex]')).toHaveLength(0);
	});

	it('puts the total in the middle, with a word under it', () => {
		render(DonutChart, { data: slices(1200, 34), centre: 'socks' });
		expect(document.querySelector('.centre')!.textContent!.replace(/\s+/g, ' ').trim()).toBe('1,234 socks');
	});

	it('has no middle when it is a pie', () => {
		render(DonutChart, { data: slices(1, 1), pie: true, centre: 'socks' });
		expect(document.querySelector('.centre')).toBeNull();
		expect(screen.getByRole('figure', { name: 'Pie chart' })).toBeTruthy();
	});

	it('writes numbers your way, without losing small ones', () => {
		render(DonutChart, { data: slices(0.0012, 0.0007) });
		expect(rows()[0]).toContain('0.0012');
		expect(rows()[1]).toContain('0.0007');
		document.body.innerHTML = '';
		render(DonutChart, { data: slices(3), format: (n) => `£${n}` });
		expect(rows()).toEqual(['Slice 1 £3 100%']);
		expect(document.querySelector('.centre')!.textContent).toContain('£3');
	});

	it('has shares that add up to 100', () => {
		render(DonutChart, { data: slices(1, 1, 1) });
		expect(shares()).toEqual(['34%', '33%', '33%']);
	});

	it('keeps a tiny slice visible, and does not call it nothing', () => {
		render(DonutChart, { data: slices(100000, 1) });
		expect(shares()).toEqual(['100%', '<1%']);
		expect(arcs()[1]).toBeGreaterThan(1);
	});

	it('draws one slice as a whole ring, with no notch', () => {
		render(DonutChart, { data: slices(5, 0) });
		expect(arcs()).toEqual([100]);
		expect(shares()).toEqual(['100%', '0%']);
	});

	it('leaves a gap between two slices of one colour', () => {
		render(DonutChart, { data: slices(1, 1) });
		for (const length of arcs()) expect(length).toBeLessThan(50);
	});

	it('copes with all zeros, and with nothing at all', () => {
		render(DonutChart, { data: slices(0, 0) });
		expect(arcs()).toEqual([]);
		expect(shares()).toEqual(['—', '—']);
		document.body.innerHTML = '';
		render(DonutChart, { data: [] });
		expect(screen.queryAllByRole('listitem')).toHaveLength(0);
	});

	it('lists a minus number without drawing it, and says so while developing', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		render(DonutChart, { data: slices(3, -1) });
		expect(rows()[1]).toBe('Slice 2 -1 —');
		expect(arcs()).toEqual([100]);
		expect(warn).toHaveBeenCalledWith(expect.stringContaining('Slice 2'));
	});

	it('accepts two slices with the same name', () => {
		const twice = [...slices(1), ...slices(1)];
		render(DonutChart, { data: twice });
		expect(rows()).toHaveLength(2);
	});

	it('fades nothing when you point at a row with no slice', async () => {
		render(DonutChart, { data: slices(3, 0) });
		const [drawn, empty] = screen.getAllByRole('listitem');
		await fireEvent.pointerOver(drawn);
		expect(screen.getByRole('figure').classList).toContain('pointing');
		await fireEvent.pointerOver(empty);
		expect(screen.getByRole('figure').classList).not.toContain('pointing');
	});

	it('does not stay faded when the lit slice goes from the data', async () => {
		const { rerender } = render(DonutChart, { data: slices(3, 1) });
		await fireEvent.pointerOver(screen.getAllByRole('listitem')[1]);
		await rerender({ data: slices(3) });
		expect(screen.getByRole('figure').classList).not.toContain('pointing');
	});
});
