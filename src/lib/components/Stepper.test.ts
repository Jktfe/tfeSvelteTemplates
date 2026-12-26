import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import Stepper from './Stepper.svelte';

const steps = ['Basket', 'Address', 'Pay'];
const setup = (props: Partial<Parameters<typeof render<typeof Stepper>>[1]> = {}) => {
	const { container } = render(Stepper, { steps, ...props });
	const count = (selector: string) => container.querySelectorAll(selector).length;
	return { container, count };
};

describe('Stepper', () => {
	it('works out what is done from one number', () => {
		const { container, count } = setup({ current: 1 });
		expect(count('li.done')).toBe(1);
		expect(container.querySelector('[aria-current="step"]')?.textContent).toContain('Address');
	});

	it.each([
		[-1, 0],
		[NaN, 0],
		[3, 3],
		[99, 3]
	])('copes when current is %s', (current, done) => {
		const { count } = setup({ current });
		expect(count('li')).toBe(3);
		expect(count('li.done')).toBe(done);
		expect(count('[aria-current]')).toBe(0);
	});

	it('copes with one step, no steps, and the same name twice', () => {
		expect(setup({ steps: ['Only'] }).count('li')).toBe(1);
		expect(setup({ steps: [] }).count('li, p')).toBe(0);
		expect(setup({ steps: ['Wait', 'Wait'] }).count('li')).toBe(2);
	});

	it('has buttons only when onSelect is passed', () => {
		expect(setup().count('button')).toBe(0);
		expect(setup({ onSelect: () => {} }).count('button')).toBe(3);
	});

	it('only lets people press steps they have reached', () => {
		const onSelect = vi.fn();
		const { container } = setup({ current: 1, onSelect });
		for (const button of container.querySelectorAll('button')) button.click();
		expect(onSelect.mock.calls).toEqual([[0], [1]]);
	});
});
