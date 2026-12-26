import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
