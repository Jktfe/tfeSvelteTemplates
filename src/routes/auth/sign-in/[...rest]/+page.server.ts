import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { env as publicEnv } from '$env/dynamic/public';
import { isBetterAuthConfigured, isSignUpOpen, toAuthUser } from '$lib/server/betterAuth';
import { pageAfterSignIn } from '$lib/server/auth';

const getDemoCredentials = () => {
	if (publicEnv.PUBLIC_DEMO_AUTH !== 'true') return null;

	return {
		email: publicEnv.PUBLIC_DEMO_USER_EMAIL || 'tester@test.com',
		password: publicEnv.PUBLIC_DEMO_USER_PASSWORD || 'test1'
	};
};

export const load: PageServerLoad = async ({ locals, url }) => {
	const redirectUrl = pageAfterSignIn(url);

	if (locals.user) {
		throw redirect(303, redirectUrl);
	}

	return {
		isConfigured: isBetterAuthConfigured(),
		isSignUpOpen: isSignUpOpen(),
		authUser: toAuthUser(locals.user),
		redirectUrl,
		demoCredentials: getDemoCredentials()
	};
};
