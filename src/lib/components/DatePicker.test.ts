import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import DatePicker from './DatePicker.svelte';

const says = (props: Record<string, unknown>) => {
	const { unmount } = render(DatePicker, props);
	const name = screen.getByRole('button').getAttribute('aria-label');
	unmount();
	return name;
};

describe('DatePicker', () => {
	it('says what the day is for, and then the day', () => {
		expect(says({ value: '2026-06-15', label: 'Dentist' })).toBe('Dentist: 15 June 2026');
		expect(says({ label: 'Dentist' })).toBe('Dentist: Choose a day');
		expect(says({ value: '2026-06-15', label: 'Dentiste', locale: 'fr-FR' })).toBe('Dentiste: 15 juin 2026');
	});

	it('uses the same calendar in every language, so the words match the days', () => {
		expect(says({ value: '2026-06-15', locale: 'th-TH' })).toContain('2026');
		expect(says({ value: '2026-06-15', locale: 'fa-IR-u-nu-latn' })).toMatch(/15.*2026|2026.*15/);
		expect(says({ value: '2026-06-15', locale: 'ar-SA-u-nu-latn' })).toMatch(/15.*2026/);
	});

	it('knows which days are real', () => {
		expect(says({ value: '2028-02-29' })).toBe('Date: 29 February 2028');
		for (const value of ['2026-02-29', '2026-02-31', '2026-13-40', 'soon', '']) expect(says({ value })).toBe('Date: Choose a day');
	});

	it('can be disabled', () => {
		render(DatePicker, { disabled: true });
		expect(screen.getByRole<HTMLButtonElement>('button').disabled).toBe(true);
	});

	it('a held Enter doesn’t carry on into it, or out of it, and nothing else on the page changes', async () => {
		const { container } = render(DatePicker);
		const box = container.querySelector('dialog')!;
		const [first, second] = [0, 1].map(() => document.body.appendChild(document.createElement('button')));
		// These give back false when something has stopped the key from working.
		const press = (where: Element) => fireEvent.keyDown(where, { key: 'Enter' });
		const hold = (where: Element) => fireEvent.keyDown(where, { key: 'Enter', repeat: true });
		await press(first);
		expect(await hold(box)).toBe(false);
		expect(await hold(second)).toBe(true);
		await press(box);
		expect(await hold(box)).toBe(true);
		expect(await hold(first)).toBe(false);
		first.remove();
		second.remove();
	});
});
