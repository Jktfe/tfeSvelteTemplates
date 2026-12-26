import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import DateRangePicker from './DateRangePicker.svelte';

const june = { min: '2026-06-01', max: '2026-07-31' };
// Some browsers write 'Wednesday, 10 June 2026', and others leave out the comma.
const day = (date: string) => screen.getByRole('button', { name: new RegExp(`day,? ${date}$`) });
const chosen = (container: HTMLElement) => [...container.querySelectorAll('[aria-selected="true"]')].map((cell) => cell.textContent!.trim());

describe('DateRangePicker', () => {
	it('shows each day once, in two months', () => {
		const { container } = render(DateRangePicker, { value: { start: '2026-06-15', end: '2026-06-18' }, ...june });
		expect([...container.querySelectorAll('caption')].map((title) => title.textContent)).toEqual(['June 2026', 'July 2026']);
		expect(container.querySelectorAll('.day')).toHaveLength(61);
		expect(chosen(container)).toEqual(['15', '16', '17', '18']);
	});

	it('chooses a first day, then a last day, and then starts again', async () => {
		const { container } = render(DateRangePicker, { value: { start: '2026-06-15', end: '2026-06-18' }, ...june });
		await fireEvent.click(day('10 June 2026'));
		expect(chosen(container)).toEqual(['10']);
		await fireEvent.click(day('12 June 2026'));
		expect(chosen(container)).toEqual(['10', '11', '12']);
		await fireEvent.click(day('11 June 2026'));
		expect(chosen(container)).toEqual(['11']);
	});

	it('starts again when the second day is before the first', async () => {
		const { container } = render(DateRangePicker, { value: { start: '2026-06-15', end: null }, ...june });
		await fireEvent.click(day('10 June 2026'));
		expect(chosen(container)).toEqual(['10']);
	});

	it('lights up the days you point at, once there is a first day', async () => {
		const { container } = render(DateRangePicker, { value: { start: '2026-06-29', end: null }, ...june });
		await fireEvent.pointerEnter(day('2 July 2026'));
		expect(chosen(container)).toEqual(['29', '30', '1', '2']);
		await fireEvent.pointerEnter(day('26 June 2026'));
		expect(chosen(container)).toEqual(['29']);
	});

	it('lights up nothing when you point at a day you can’t choose', async () => {
		const { container } = render(DateRangePicker, { value: { start: '2026-06-15', end: null }, ...june, max: '2026-06-20' });
		await fireEvent.pointerEnter(day('25 June 2026'));
		expect(chosen(container)).toEqual(['15']);
	});

	it('starts the week where the place does', () => {
		const { container } = render(DateRangePicker, { ...june, locale: 'en-US' });
		expect(container.querySelector('th')!.textContent).toBe('Sun');
	});

	it('goes back to the days it started with, even if the page has changed its own since', async () => {
		const form = document.body.appendChild(document.createElement('form'));
		const stay = { start: '2026-06-15', end: '2026-06-18' };
		render(DateRangePicker, { target: form, props: { value: stay, name: 'stay', ...june } });
		stay.end = '2026-06-30';
		await fireEvent.click(day('20 June 2026'));
		expect(new FormData(form).get('stay-start')).toBe('2026-06-20');
		form.reset();
		await new Promise((done) => setTimeout(done, 5)); // It waits a moment before going back.
		expect(new FormData(form).get('stay-end')).toBe('2026-06-18');
	});

	it('holding Enter doesn’t choose a day twice, but still turns the pages', async () => {
		render(DateRangePicker, { value: { start: '2026-06-15', end: null } });
		// This gives back false when something has stopped the key from working.
		expect(await fireEvent.keyDown(day('10 June 2026'), { key: 'Enter' })).toBe(true);
		expect(await fireEvent.keyDown(day('10 June 2026'), { key: 'Enter', repeat: true })).toBe(false);
		expect(await fireEvent.keyDown(screen.getByRole('button', { name: 'Next month' }), { key: 'Enter', repeat: true })).toBe(true);
	});
});
