import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Editor, { type EditorData } from './Editor.svelte';

const card: EditorData = {
	id: 7,
	heading: 'Mountains',
	compactText: 'High up',
	expandedText: 'A long way up.',
	imageSrc: 'https://example.com/mountain.jpg',
	imageAlt: 'A snowy peak',
	bgColor: 'bg-blue-100',
	category: 'places'
};

const field = (name: RegExp) => screen.getByRole<HTMLInputElement>('textbox', { name });

describe('Editor', () => {
	it('opens an empty form for a new card', () => {
		render(Editor);
		expect(screen.getByRole('dialog', { name: 'Create a card' })).toBeTruthy();
		expect(field(/^Heading/).value).toBe('');
		expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Lime' }).checked).toBe(true);
	});

	it('fills in the form when editing', () => {
		render(Editor, { mode: 'edit', initialData: card });
		expect(screen.getByRole('dialog', { name: 'Edit card' })).toBeTruthy();
		expect(field(/^Heading/).value).toBe('Mountains');
		expect(field(/^What the image shows/).value).toBe('A snowy peak');
		expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Blue' }).checked).toBe(true);
	});

	it('warns when nothing will be kept', async () => {
		const { rerender } = render(Editor);
		expect(screen.getByText(/No database is connected/)).toBeTruthy();
		await rerender({ usingDatabase: true });
		expect(screen.queryByText(/No database is connected/)).toBeNull();
	});

	it('shows the card as you type, without touching the original', async () => {
		render(Editor, { mode: 'edit', initialData: card });
		await userEvent.type(field(/^Heading/), ' at dawn');
		expect(screen.getByText('Mountains at dawn')).toBeTruthy();
		expect(card.heading).toBe('Mountains');
	});

	it('saves the finished card, with its id and category', async () => {
		const onSave = vi.fn();
		render(Editor, { mode: 'edit', initialData: card, onSave });
		await userEvent.type(field(/^Heading/), ' at dawn  ');
		await userEvent.click(screen.getByRole('radio', { name: 'Pink' }));
		await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
		expect(onSave).toHaveBeenCalledExactlyOnceWith({
			...card,
			heading: 'Mountains at dawn',
			bgColor: 'bg-pink-100'
		});
	});

	it('does not save when something is missing, or is only spaces', async () => {
		const onSave = vi.fn();
		render(Editor, { mode: 'edit', initialData: card, onSave });
		await userEvent.clear(field(/^Heading/));
		await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
		await userEvent.type(field(/^Heading/), '   ');
		await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
		expect(onSave).not.toHaveBeenCalled();
	});

	it('saves only once, however often you press the button', async () => {
		let finish = () => {};
		const onSave = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
		render(Editor, { mode: 'edit', initialData: card, onSave });
		await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
		await userEvent.click(screen.getByRole('button', { name: 'Saving…' }));
		expect(onSave).toHaveBeenCalledTimes(1);
		finish();
		expect(await screen.findByRole('button', { name: 'Save changes' })).toBeTruthy();
	});

	it('locks the fields while saving, and shows the message if it fails', async () => {
		let fail = () => {};
		const onSave = () => new Promise<void>((_, reject) => (fail = () => reject(new Error('No.'))));
		render(Editor, { mode: 'edit', initialData: card, onSave });
		const heading = field(/^Heading/);
		await userEvent.type(heading, '{Enter}');
		expect(heading.closest('[inert]')).toBeTruthy();
		expect(document.activeElement).not.toBe(heading); // Safari would let you carry on typing.
		fail();
		const message = await screen.findByRole('alert');
		expect(heading.closest('[inert]')).toBeNull();
		await waitFor(() => expect(document.activeElement).toBe(message));
	});

	it('stays open and says why when saving fails', async () => {
		const onSave = vi.fn().mockRejectedValue(new Error('You are offline.'));
		render(Editor, { mode: 'edit', initialData: card, onSave });
		await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
		expect((await screen.findByRole('alert')).textContent).toContain('You are offline.');
		expect(field(/^Heading/).value).toBe('Mountains');
	});

	it('does not call saving "cancelled" when you hide it afterwards', async () => {
		const onCancel = vi.fn();
		const { unmount } = render(Editor, { onCancel });
		unmount();
		await new Promise((resolve) => setTimeout(resolve, 20));
		expect(onCancel).not.toHaveBeenCalled();
	});

	it('tells you when it is cancelled', async () => {
		const onCancel = vi.fn();
		render(Editor, { onCancel });
		await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
		await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(1));
	});
});
