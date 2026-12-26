import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import Harness from './OrbitalRingTestHarness.test.svelte';

const delays = (el: Element) => [...el.querySelectorAll<HTMLElement>('li')].map((li) => li.style.getPropertyValue('--delay'));

describe('OrbitalRing', () => {
	it('is a named list, in the order given', () => {
		const { container } = render(Harness);
		expect(container.querySelector('ul')!.getAttribute('aria-label')).toBe('Words');
		expect([...container.querySelectorAll('li')].map((li) => li.textContent!.trim())).toEqual(['one', 'two', 'three', 'four']);
	});

	it('starts each item a little later round the circle, so they are evenly spaced', () => {
		const { container } = render(Harness, { seconds: 20 });
		expect(delays(container)).toEqual(['0s', '-5s', '-10s', '-15s']);
	});

	it('copes with none, and one', () => {
		expect(render(Harness, { items: [] }).container.querySelectorAll('li')).toHaveLength(0);
		expect(delays(render(Harness, { items: ['alone'] }).container)).toEqual(['0s']);
	});

	it.each([0, -3, NaN])('uses the usual speed if seconds is %s', (seconds) => {
		const { container } = render(Harness, { seconds });
		expect(delays(container)[1]).toBe('-5s');
	});

	it('starts them all afresh when one is added, or they would bunch up', async () => {
		const { container, rerender } = render(Harness, { items: ['one', 'two', 'three'] });
		const first = container.querySelector('li');
		await rerender({ items: ['one', 'two', 'three', 'four'] });
		expect(container.querySelector('li')).not.toBe(first);
		expect(delays(container)).toEqual(['0s', '-5s', '-10s', '-15s']);
	});

	it('has a Pause button that says whether it is on', async () => {
		const { container } = render(Harness);
		const button = container.querySelector('button')!;
		expect(button.getAttribute('aria-label')).toBe('Pause');
		expect(button.getAttribute('aria-pressed')).toBe('false');
		await fireEvent.click(button);
		expect(button.getAttribute('aria-pressed')).toBe('true');
	});

	it('puts what is in the middle outside the list', () => {
		const { container } = render(Harness);
		const middle = container.querySelector('b')!;
		expect(middle.closest('ul')).toBeNull();
	});
});
