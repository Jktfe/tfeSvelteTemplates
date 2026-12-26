import { render, screen } from '@testing-library/svelte';
import { expect, test, vi } from 'vitest';
import SwishButton from './SwishButton.svelte';

test("it's a button that doesn't send a form by accident", () => {
	render(SwishButton, { text: 'Go' });
	expect(screen.getByRole('button', { name: 'Go' })).toHaveAttribute('type', 'button');
});

test('it can send a form when you ask it to', () => {
	render(SwishButton, { text: 'Go', type: 'submit' });
	expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
});

test('with an href, it is a link', () => {
	render(SwishButton, { text: 'Go', href: '/here' });
	const link = screen.getByRole('link', { name: 'Go' });
	expect(link).toHaveAttribute('href', '/here');
	expect(link).not.toHaveAttribute('type');
});

test('pressing it calls onclick, unless it is disabled', async () => {
	const onclick = vi.fn();
	const { rerender } = render(SwishButton, { text: 'Go', onclick });
	screen.getByRole('button').click();
	expect(onclick).toHaveBeenCalledTimes(1);
	await rerender({ disabled: true });
	screen.getByRole('button').click();
	expect(onclick).toHaveBeenCalledTimes(1);
});

test('your own class is added to it', () => {
	render(SwishButton, { text: 'Go', class: 'mine' });
	expect(screen.getByRole('button')).toHaveClass('swish', 'mine');
});
