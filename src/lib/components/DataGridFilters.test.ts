import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import DataGridFilters, { type DataGridFilterValues } from './DataGridFilters.svelte';

const everyone = { departments: [], statuses: [], salaryMin: -Infinity, salaryMax: Infinity, hireDateFrom: '', hireDateTo: '' };

function setup(props = {}) {
	const heard = vi.fn<(filters: DataGridFilterValues) => void>();
	const view = render(DataGridFilters, {
		departments: ['Kitchen', 'Reception'],
		statuses: ['working', 'asleep'],
		salaryRange: { min: 0, max: 100000 },
		open: true,
		onFiltersChange: heard,
		...props
	});
	return { ...view, latest: () => heard.mock.lastCall![0] };
}
const set = (name: string, value: string) => fireEvent.input(screen.getByLabelText(name), { target: { value } });
const clear = () => screen.queryByRole('button', { name: 'Clear all' });

describe('DataGridFilters', () => {
	it('is closed until you open it, and lets everyone through', () => {
		const { container, latest } = setup({ open: undefined });
		expect(container.querySelector('details')!.open).toBe(false);
		expect(latest()).toEqual(everyone);
		expect(clear()).toBeNull();
	});

	it('hears about each tick', async () => {
		const { latest } = setup();
		await fireEvent.click(screen.getByLabelText('Reception'));
		await fireEvent.click(screen.getByLabelText('asleep'));
		expect(latest()).toEqual({ ...everyone, departments: ['Reception'], statuses: ['asleep'] });
		await fireEvent.click(screen.getByLabelText('Reception'));
		expect(latest().departments).toEqual([]);
	});

	it('leaves out ticks when there is nothing to tick', () => {
		setup({ departments: [], statuses: undefined });
		expect(screen.queryAllByRole('checkbox')).toEqual([]);
	});

	it('says the salaries in pounds, and one slider pushes the other', async () => {
		const { latest } = setup();
		expect(screen.getByRole('group', { name: 'Any salary' })).toBeTruthy();
		await set('Highest salary', '60000');
		expect(screen.getByRole('group', { name: 'Up to £60,000' })).toBeTruthy();
		await set('Lowest salary', '90000');
		expect(latest()).toMatchObject({ salaryMin: 90000, salaryMax: 90000 });
		await set('Highest salary', '40000');
		expect(latest()).toMatchObject({ salaryMin: 40000, salaryMax: 40000 });
		expect(screen.getByRole('group', { name: '£40,000 to £40,000' })).toBeTruthy();
		expect(screen.getByLabelText('Lowest salary').getAttribute('aria-valuetext')).toBe('£40,000');
	});

	it('has no limit when a slider is at its end, even if the steps stop short of it', async () => {
		const { latest } = setup({ salaryRange: { min: 0, max: 98000 } });
		await set('Lowest salary', '95000');
		await set('Highest salary', '95000');
		expect(latest()).toMatchObject({ salaryMin: 95000, salaryMax: Infinity });
		expect(screen.getByRole('group', { name: '£95,000 or more' })).toBeTruthy();
		await set('Lowest salary', '0');
		expect(latest()).toEqual(everyone);
		expect(clear()).toBeNull();
	});

	it('pushes the other date along, but not while you type', async () => {
		const { latest } = setup();
		await set('From', '1900-01-01');
		await set('To', '0002-01-01');
		expect(latest()).toMatchObject({ hireDateFrom: '1900-01-01', hireDateTo: '0002-01-01' });
		await set('To', '1800-01-01');
		await fireEvent.blur(screen.getByLabelText('To'));
		expect(latest()).toMatchObject({ hireDateFrom: '1800-01-01', hireDateTo: '1800-01-01' });
		await set('From', '1950-01-01');
		await fireEvent.blur(screen.getByLabelText('From'));
		expect(latest()).toMatchObject({ hireDateFrom: '1950-01-01', hireDateTo: '1950-01-01' });
	});

	it('counts each kind of filter once, and clears them all', async () => {
		const { container, latest } = setup();
		await fireEvent.click(screen.getByLabelText('Kitchen'));
		await fireEvent.click(screen.getByLabelText('Reception'));
		expect(screen.getByText('1 in use')).toBeTruthy();
		await set('From', '1742-10-31');
		await set('Lowest salary', '5000');
		expect(screen.getByText('3 in use')).toBeTruthy();

		await fireEvent.click(clear()!);
		expect(latest()).toEqual(everyone);
		expect(screen.getByLabelText<HTMLInputElement>('Kitchen').checked).toBe(false);
		expect(clear()).toBeNull();
		expect(document.activeElement).toBe(container.querySelector('summary'));
	});

	it('gives your page a copy, so changing it changes nothing here', async () => {
		const { latest } = setup();
		await fireEvent.click(screen.getByLabelText('Kitchen'));
		latest().departments.push('The Attic');
		await fireEvent.click(screen.getByLabelText('Reception'));
		expect(latest().departments).toEqual(['Kitchen', 'Reception']);
	});
});
