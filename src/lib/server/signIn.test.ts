import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pageAfterSignIn } from './auth';

vi.mock('$app/server', () => ({ getRequestEvent: vi.fn() }));

const signUp = async () => {
	const { auth } = await import('./betterAuth');
	return auth.handler(
		new Request('http://localhost:5173/api/auth/sign-up/email', {
			method: 'POST',
			headers: { 'content-type': 'application/json', origin: 'http://localhost:5173' },
			body: JSON.stringify({ name: 'A Stranger', email: 'stranger@example.com', password: 'long-enough' })
		})
	);
};

describe('new accounts', () => {
	beforeEach(() => vi.resetModules());
	afterEach(() => vi.unstubAllEnvs());

	it('are refused by the server itself, not only hidden on the page', async () => {
		vi.stubEnv('ALLOW_SIGN_UP', '');
		const response = await signUp();
		expect(response.status).toBe(400);
		expect((await response.json()).code).toBe('EMAIL_PASSWORD_SIGN_UP_DISABLED');
	});

	it('are open only when you ask for them', async () => {
		vi.stubEnv('ALLOW_SIGN_UP', 'yes');
		expect((await import('./betterAuth')).isSignUpOpen()).toBe(false);
		vi.stubEnv('ALLOW_SIGN_UP', 'true');
		expect((await import('./betterAuth')).isSignUpOpen()).toBe(true);
	});
});

it.each(['/update-user', '/change-password', '/list-sessions', '/revoke-session', '/revoke-sessions', '/revoke-other-sessions'])(
	'nobody can use %s, as the demo account is shared',
	async (path) => {
		const { auth } = await import('./betterAuth');
		for (const start of ['/api/auth', '/_app/remote/api/auth', '/anything/api/auth']) {
			for (const method of ['GET', 'POST']) {
				const response = await auth.handler(new Request(`http://localhost:5173${start}${path}`, { method, headers: { origin: 'http://localhost:5173' } }));
				expect(response.status).toBe(404);
			}
		}
	}
);

it('signing in and out still have their addresses', async () => {
	const { auth } = await import('./betterAuth');
	for (const path of ['/sign-in/email', '/sign-out']) {
		const response = await auth.handler(new Request(`http://localhost:5173/api/auth${path}`, { method: 'POST', headers: { origin: 'http://localhost:5173' } }));
		expect(response.status).not.toBe(404);
	}
});

it.each([
	['/profile?tab=2#name', '/profile?tab=2#name'],
	['https://our.site/profile', '/profile'],
	[null, '/dashboard'],
	['https://evil.example', '/dashboard'],
	['//evil.example', '/dashboard'],
	['/\\evil.example', '/dashboard'],
	['\t//evil.example', '/dashboard'],
	['/.//evil.example', '/evil.example'],
	['javascript:alert(1)', '/dashboard'],
	['http://[', '/dashboard']
])('after signing in, %s leads to %s', (wanted, page) => {
	const url = new URL('https://our.site/auth/sign-in');
	if (wanted) url.searchParams.set('redirect_url', wanted);
	expect(pageAfterSignIn(url)).toBe(page);
});
