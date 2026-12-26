import { getRequestEvent } from '$app/server';
import { env } from '$env/dynamic/private';
import { Pool } from '@neondatabase/serverless';
import { betterAuth, type User } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import type { AuthUser } from '$lib/types';
import { isPlaceholderDatabaseUrl } from './dataSource';

const databaseUrl = env.DATABASE_URL;
const authSecret = env.BETTER_AUTH_SECRET;
const authBaseUrl = env.BETTER_AUTH_URL;
const placeholderSecret = 'replace_with_a_long_random_secret';

export const isBetterAuthConfigured = (): boolean =>
	!isPlaceholderDatabaseUrl(databaseUrl) && !!authSecret && authSecret !== placeholderSecret && !!authBaseUrl;

/**
 * Everybody can share the demo account, so nobody may change its password, or see or end other people's visits.
 * No page here uses these. If yours needs one, take it off the list.
 */
const closedPaths = ['/update-user', '/change-password', '/list-sessions', '/revoke-session', '/revoke-sessions', '/revoke-other-sessions'];

/** New accounts are off unless you ask for them, so a public demo doesn't collect strangers' details. */
export const isSignUpOpen = (): boolean => env.ALLOW_SIGN_UP === 'true';

export const auth = betterAuth({
	database: new Pool({
		connectionString: databaseUrl || 'postgresql://disabled:disabled@localhost:5432/disabled'
	}),
	secret: authSecret || 'development-only-better-auth-secret-change-me',
	baseURL: authBaseUrl || 'http://localhost:5173',
	emailAndPassword: {
		enabled: true,
		disableSignUp: !isSignUpOpen()
	},
	hooks: {
		// Better Auth's own `disabledPaths` reads the address as it was typed, and an odd one can slip past it.
		// `path` here is what's really about to run.
		before: createAuthMiddleware(async ({ path }) => {
			if (closedPaths.includes(path)) throw new APIError('NOT_FOUND');
		})
	},
	plugins: [sveltekitCookies(getRequestEvent)]
});

export const toAuthUser = (user: User | null | undefined): AuthUser | null => {
	if (!user) return null;

	return {
		id: user.id,
		name: user.name,
		email: user.email,
		image: user.image ?? null
	};
};
