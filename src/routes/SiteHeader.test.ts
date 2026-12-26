import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SiteHeader from './SiteHeader.svelte';

const { page, goto, invalidateAll, signOut } = vi.hoisted(() => ({
	page: { url: new URL('http://localhost/drawer') },
	goto: vi.fn(),
	invalidateAll: vi.fn(),
	signOut: vi.fn()
}));
vi.mock('$app/state', () => ({ page }));
vi.mock('$app/navigation', () => ({ goto, invalidateAll }));
vi.mock('$lib/auth-client', () => ({ authClient: { signOut } }));

const visitor = { id: '1', name: 'A Goose', email: 'goose@example.com' };

describe('SiteHeader', () => {
	beforeEach(() => {
		page.url = new URL('http://localhost/drawer');
		window.matchMedia ??= vi.fn().mockReturnValue({ matches: false });
	});

	it('offers to sign people in', () => {
		render(SiteHeader, { isAuthConfigured: true, authUser: null });
		expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/auth/sign-in');
		expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull();
	});

	it('shows who is signed in, and signs them out', async () => {
		render(SiteHeader, { isAuthConfigured: true, authUser: visitor });
		expect(screen.getByRole('link', { name: 'View profile for A Goose' })).toHaveAttribute('href', '/profile');
		await fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
		await waitFor(() => expect(goto).toHaveBeenCalledWith('/auth/sign-in'));
		expect(signOut).toHaveBeenCalled();
		expect(invalidateAll).toHaveBeenCalled();
	});

	it('only mentions that signing in is off on the pages that need it', () => {
		const { unmount } = render(SiteHeader, { isAuthConfigured: false, authUser: null });
		expect(screen.queryByText('Auth Offline')).toBeNull();
		unmount();
		page.url = new URL('http://localhost/auth/sign-in');
		render(SiteHeader, { isAuthConfigured: false, authUser: null });
		expect(screen.getByText('Auth Offline')).toBeTruthy();
	});

	it('marks the component on pages inside its folder too', () => {
		page.url = new URL('http://localhost/drawer/more');
		render(SiteHeader, { isAuthConfigured: false, authUser: null });
		expect(document.querySelector('[aria-current="page"]')).toHaveTextContent('Drawer');
	});
});
