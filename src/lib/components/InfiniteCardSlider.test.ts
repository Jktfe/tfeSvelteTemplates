import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import Slider from './InfiniteCardSliderTestHarness.test.svelte';

const words = ['one', 'two', 'three', 'four', 'five'];

/** The cards by how far they are from the front, like { '-1': '4: five', '0': '0: one' }. */
const row = (container: HTMLElement) =>
	Object.fromEntries([...container.querySelectorAll('li')].map((card) => [card.style.getPropertyValue('--away'), card.textContent!.trim()]));

describe('InfiniteCardSlider', () => {
	it('puts the last cards to the left of the first', () => {
		const { container } = render(Slider, { items: words });
		expect(row(container)).toEqual({ '-2': '3: four', '-1': '4: five', '0': '0: one', '1': '1: two', '2': '2: three' });
	});

	it('goes round for ever, both ways', async () => {
		const { container } = render(Slider, { items: words });
		for (let i = 0; i < 12; i++) await userEvent.click(screen.getByLabelText('Next card'));
		expect(row(container)['0']).toBe('2: three');
		expect(Object.keys(row(container)).map(Number).sort((a, b) => a - b)).toEqual([-2, -1, 0, 1, 2]);
		for (let i = 0; i < 13; i++) await userEvent.click(screen.getByLabelText('Previous card'));
		expect(row(container)['0']).toBe('4: five');
		expect(screen.getByRole('status').textContent).toBe('5 of 5');
	});

	it('stays on a real card when the list gets shorter', async () => {
		const { container, rerender } = render(Slider, { items: words });
		await userEvent.click(screen.getByLabelText('Previous card'));
		await rerender({ items: words.slice(0, 2) });
		expect(row(container)['0']).toMatch(/one|two/);
	});

	it('as a fan, shows five cards, and you can only press those', () => {
		const { container } = render(Slider, { items: [...words, 'six', 'seven', 'eight', 'nine'], fan: true });
		expect(container.querySelector('ul')!.classList).toContain('fan');
		const pressable = [...container.querySelectorAll<HTMLElement>('li:not(.gone)')].map((card) => card.style.getPropertyValue('--away'));
		expect(pressable.map(Number).sort((a, b) => a - b)).toEqual([-2, -1, 0, 1, 2]);
	});

	it('copes with one card, or none', () => {
		const one = render(Slider, { items: ['only'] }).container;
		expect(row(one)).toEqual({ '0': '0: only' });
		expect(one.querySelector<HTMLElement>('.controls')!.hidden).toBe(true);
		expect(render(Slider, { items: [] }).container.querySelectorAll('li')).toHaveLength(0);
	});
});
