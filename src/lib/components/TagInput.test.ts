import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import TagInput from './TagInput.svelte';

const tags = () => screen.queryAllByRole('listitem').map((tag) => tag.textContent!.trim());

describe('TagInput', () => {
	it('shows its label, and names the box and the list with it', () => {
		render(TagInput, { label: 'Fillings', value: ['Cheese'] });
		expect(screen.getByText('Fillings')).toBeTruthy();
		expect(screen.getByRole('textbox', { name: 'Fillings' })).toBeTruthy();
		expect(screen.getByRole('list', { name: 'Fillings' })).toBeTruthy();
	});

	it('adds with Enter or a comma, and tidies up spaces', async () => {
		render(TagInput, { label: 'Fillings' });
		await userEvent.type(screen.getByRole('textbox'), '  egg {Enter}ham,');
		expect(tags()).toEqual(['egg', 'ham']);
	});

	it('refuses the same tag twice, too many, and whatever check says no to', async () => {
		const check = (tag: string) => tag === 'sock' && 'Not a sock.';
		render(TagInput, { label: 'Fillings', value: ['Cheese'], max: 2, check });
		const box = screen.getByRole('textbox');
		const why = screen.getByRole('status');
		await userEvent.type(box, 'CHEESE{Enter}');
		expect(why.textContent).toContain('already got');
		await userEvent.clear(box);
		await userEvent.type(box, 'sock{Enter}');
		expect(why.textContent).toBe('Not a sock.');
		await userEvent.clear(box);
		await userEvent.type(box, 'egg{Enter}ham{Enter}');
		expect(why.textContent).toContain('That’s all 2');
		expect(tags()).toEqual(['Cheese', 'egg']);
	});

	it('sends every tag in a form, but not when disabled', async () => {
		const { container, rerender } = render(TagInput, { label: 'Guests', name: 'guest', value: ['Cat', 'Bear'] });
		const form = document.createElement('form');
		form.append(...container.childNodes);
		expect(new FormData(form).getAll('guest')).toEqual(['Cat', 'Bear']);
		await rerender({ disabled: true });
		expect(new FormData(form).getAll('guest')).toEqual([]);
		expect(form.querySelectorAll('button')).toHaveLength(0);
	});

	it('copes with two tags the same', () => {
		render(TagInput, { label: 'Fillings', value: ['egg', 'egg'] });
		expect(tags()).toEqual(['egg', 'egg']);
	});

	it('goes back to the tags it started with, even if the page has added to its own list since', async () => {
		const form = document.body.appendChild(document.createElement('form'));
		const list = ['Cheese'];
		render(TagInput, { target: form, props: { label: 'Fillings', value: list, name: 'filling' } });
		list.push('A sock');
		await fireEvent.click(form.querySelector('button')!);
		expect(new FormData(form).getAll('filling')).not.toContain('Cheese');
		form.reset();
		await new Promise((done) => setTimeout(done, 5)); // It waits a moment before going back.
		expect(new FormData(form).getAll('filling')).toEqual(['Cheese']);
	});
});
