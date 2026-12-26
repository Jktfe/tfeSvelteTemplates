import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import Harness from './PerspectiveGridTestHarness.test.svelte';

describe('PerspectiveGrid', () => {
	it('shows the words, and hides the floor from screen readers', () => {
		const { container, getByRole } = render(Harness);
		expect(getByRole('heading', { name: 'Somewhere behind it' })).toBeTruthy();
		expect(container.querySelector('.tfe-floor-view')!.getAttribute('aria-hidden')).toBe('true');
	});

	it('can be paused', () => {
		const { container } = render(Harness, { props: { paused: true } });
		expect(container.querySelector('.tfe-floor-tiles')!.classList.contains('tfe-floor-still')).toBe(true);
	});

	it('uses class names that other people’s styles won’t catch', () => {
		const { container } = render(Harness);
		const names = [...container.querySelectorAll('[class]')].flatMap((el) => [...el.classList]);
		expect(names.length).toBeGreaterThan(0);
		// The s- ones are Svelte's own.
		expect(names.filter((name) => !name.startsWith('tfe-floor') && !name.startsWith('s-') && !name.startsWith('svelte-'))).toEqual([]);
	});
});
