import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { isBetterAuthConfigured, isSignUpOpen, toAuthUser } from '$lib/server/betterAuth';
import { pageAfterSignIn } from '$lib/server/auth';

export const load: PageServerLoad = async ({ locals, url }) => {
	const redirectUrl = pageAfterSignIn(url);

	if (locals.user) {
		throw redirect(303, redirectUrl);
	}

	return {
		isConfigured: isBetterAuthConfigured(),
		isSignUpOpen: isSignUpOpen(),
		authUser: toAuthUser(locals.user),
		redirectUrl
	};
};
