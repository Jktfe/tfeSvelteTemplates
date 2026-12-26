import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import Combobox from './Combobox.svelte';

const options = [
	{ value: 'fr', label: 'France' },
	{ value: 'de', label: 'Germany' },
	{ value: 'gb', label: 'United Kingdom' }
];
const box = () => screen.getByLabelText<HTMLInputElement>('Country', { selector: 'input' });
// This pretend browser thinks the list is hidden, as it doesn't know about popovers. The browser tests check that it shows.
const rows = () => screen.queryAllByRole('option', { hidden: true }).map((row) => row.textContent!.trim());

describe('Combobox', () => {
	it('shows its label, and the choice', () => {
		render(Combobox, { label: 'Country', options, value: 'de' });
		expect(box().value).toBe('Germany');
		expect(rows()).toEqual([]);
	});

	it('finds the letters anywhere, big or small', async () => {
		render(Combobox, { label: 'Country', options, emptyMessage: 'Not on this planet' });
		await fireEvent.input(box(), { target: { value: ' KING ' } });
		expect(rows()).toEqual(['United Kingdom']);
		await fireEvent.input(box(), { target: { value: 'zzz' } });
		expect(rows()).toEqual(['Not on this planet']);
	});

	it('takes several choices, and leaves them out of the list', async () => {
		render(Combobox, { label: 'Country', options, value: ['fr'], multiple: true });
		await fireEvent.focus(box());
		expect(rows()).toEqual(['Germany', 'United Kingdom']);
		await fireEvent.click(screen.getByRole('option', { name: 'Germany', hidden: true }));
		expect(rows()).toEqual(['United Kingdom']);
		await fireEvent.click(screen.getByRole('button', { name: 'Remove France' }));
		expect(rows()).toEqual(['France', 'United Kingdom']);
	});

	it('shows a choice that isn’t in the list as it is', () => {
		render(Combobox, { label: 'Country', options, value: 'atlantis' });
		expect(box().value).toBe('atlantis');
	});

	it('can be disabled', () => {
		render(Combobox, { label: 'Country', options, value: ['fr'], multiple: true, disabled: true });
		expect(box().disabled).toBe(true);
		expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Remove France' }).disabled).toBe(true);
	});

	it('goes back to the choices it started with, even if the page has added to its own list since', async () => {
		const form = document.body.appendChild(document.createElement('form'));
		const list = ['fr'];
		render(Combobox, { target: form, props: { label: 'Country', options, value: list, multiple: true, name: 'country' } });
		list.push('de');
		await fireEvent.click(screen.getByRole('button', { name: 'Remove France' }));
		expect(new FormData(form).getAll('country')).not.toContain('fr');
		form.reset();
		await new Promise((done) => setTimeout(done, 5)); // It waits a moment before going back.
		expect(new FormData(form).getAll('country')).toEqual(['fr']);
	});
});
