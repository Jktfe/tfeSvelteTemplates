/** The "delete account" drawer keeps what's inside it when it shuts, so the page has to empty it each time. */
import { expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import ProfilePage from './+page.svelte';

vi.mock('$app/navigation', () => ({ goto: vi.fn(), invalidateAll: vi.fn() }));
vi.mock('$lib/auth-client', () => ({ authClient: { signOut: vi.fn() } }));

it('opens the delete drawer afresh each time', async () => {
	const authUser = { id: '1', name: 'Goose', email: 'goose@example.com' };
	render(ProfilePage, { data: { authUser } } as never);
	const openIt = screen.getByRole('button', { name: 'Delete account…' });
	const box = () => screen.getByPlaceholderText('Type DELETE');

	await fireEvent.click(openIt);
	await fireEvent.input(box(), { target: { value: 'DELETE' } });
	const drawer = box().closest('dialog')!;
	const button = (words: string) =>
		[...drawer.querySelectorAll('button')].find((el) => el.textContent?.trim() === words)!;
	await fireEvent.click(button('Delete account'));
	expect(drawer.textContent).toContain('Demo only');

	await fireEvent.click(button('Cancel'));
	expect(drawer.open).toBe(false);
	await fireEvent.click(openIt);
	expect(drawer.open).toBe(true);
	expect(box()).toHaveProperty('value', '');
	expect(drawer.textContent).not.toContain('Demo only');
	expect(button('Delete account').disabled).toBe(true);
});
