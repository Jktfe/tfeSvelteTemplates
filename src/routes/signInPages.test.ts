/**
 * The sign-in overview and the two pages behind it draw their icons with fine lines.
 * The pages behind sign-in can't be opened without a database, so their source is read instead.
 */
import { describe, it, expect } from 'vitest';
import auth from './auth/+page.svelte?raw';
import dashboard from './(protected)/dashboard/+page.svelte?raw';
import profile from './(protected)/profile/+page.svelte?raw';

describe.each([
	['auth', auth],
	['dashboard', dashboard],
	['profile', profile]
])('%s page', (_name, source) => {
	it('has no emoji', () => {
		expect(source.match(/\p{Extended_Pictographic}/gu)).toBeNull();
	});
});

it('invents its own villagers, rather than giving real people things they never did', () => {
	expect(dashboard).not.toMatch(/Lovelace|Hopper|Hamilton|Johnson|Lamarr|Clarke/);
});
