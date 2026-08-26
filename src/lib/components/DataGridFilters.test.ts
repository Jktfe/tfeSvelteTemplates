/**
 * ============================================================
 * DataGridFilters Tests
 * ============================================================
 *
 * Covers:
 *   ✓ Renders a collapsed panel by default (initiallyExpanded=false)
 *   ✓ Expands to reveal filter groups when toggled
 *   ✓ Renders department + status checkboxes from props
 *   ✓ Toggling a department checkbox updates onFiltersChange
 *   ✓ Applies an active-filter count badge
 *   ✓ Clear All resets filters back to defaults
 *   ✓ Shows Clear All only when a filter is active
 *
 * Run:
 *   bun run test -- DataGridFilters
 * ============================================================
 */

import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import DataGridFilters from './DataGridFilters.svelte';

const props = {
	departments: ['Engineering', 'Design'],
	statuses: ['Active', 'On Leave']
};

describe('DataGridFilters', () => {
	it('renders collapsed by default', () => {
		const { container } = render(DataGridFilters, props);
		expect(container.querySelector('.filters-panel')).toBeNull();
	});

	it('renders expanded when initiallyExpanded=true', () => {
		const { container } = render(DataGridFilters, {
			...props,
			initiallyExpanded: true
		});
		expect(container.querySelector('.filters-panel')).toBeTruthy();
	});

	it('expands and collapses on toggle', async () => {
		const { container } = render(DataGridFilters, props);
		const button = container.querySelector('.expand-button') as HTMLButtonElement;
		expect(container.querySelector('.filters-panel')).toBeNull();
		await fireEvent.click(button);
		expect(container.querySelector('.filters-panel')).toBeTruthy();
		expect(button.getAttribute('aria-expanded')).toBe('true');
		await fireEvent.click(button);
		expect(container.querySelector('.filters-panel')).toBeNull();
	});

	it('renders department and status checkboxes when provided', () => {
		const { container } = render(DataGridFilters, {
			...props,
			initiallyExpanded: true
		});
		const checkboxes = Array.from(
			container.querySelectorAll('input[type="checkbox"]')
		) as HTMLInputElement[];
		expect(checkboxes).toHaveLength(4);
	});

	it('toggling a department checkbox fires onFiltersChange', async () => {
		const onFiltersChange = vi.fn();
		const { container } = render(DataGridFilters, {
			...props,
			initiallyExpanded: true,
			onFiltersChange
		});
		const checkboxes = Array.from(
			container.querySelectorAll('input[type="checkbox"]')
		) as HTMLInputElement[];
		await fireEvent.click(checkboxes[0]);
		expect(onFiltersChange).toHaveBeenCalled();
		const lastCall = onFiltersChange.mock.calls.at(-1)?.[0];
		expect(lastCall.departments).toContain('Engineering');
	});

	it('shows an active filter count badge after selecting a filter', async () => {
		const { container } = render(DataGridFilters, {
			...props,
			initiallyExpanded: true
		});
		expect(container.querySelector('.filter-badge')).toBeNull();
		const checkboxes = Array.from(
			container.querySelectorAll('input[type="checkbox"]')
		) as HTMLInputElement[];
		await fireEvent.click(checkboxes[0]);
		expect(container.querySelector('.filter-badge')?.textContent?.trim()).toBe('1');
	});

	it('clear all resets active filters', async () => {
		const onFiltersChange = vi.fn();
		const { container } = render(DataGridFilters, {
			...props,
			initiallyExpanded: true,
			onFiltersChange
		});
		const checkboxes = Array.from(
			container.querySelectorAll('input[type="checkbox"]')
		) as HTMLInputElement[];
		await fireEvent.click(checkboxes[0]);
		expect(container.querySelector('.clear-button')).toBeTruthy();
		await fireEvent.click(container.querySelector('.clear-button') as HTMLButtonElement);
		expect(container.querySelector('.filter-badge')).toBeNull();
	});
});
