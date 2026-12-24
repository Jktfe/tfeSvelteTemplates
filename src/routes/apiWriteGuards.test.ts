/**
 * Saving needs a signed-in user: 401 when signed out, and 403 for the
 * read-only public demo account. These run the real handlers with a pretend
 * database, so no real one is needed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { neonMock, sqlMock, publicEnv } = vi.hoisted(() => {
	const sqlMock = vi.fn();
	return {
		sqlMock,
		neonMock: vi.fn(() => sqlMock),
		publicEnv: {} as Record<string, string | undefined>
	};
});

vi.mock('@neondatabase/serverless', () => ({ neon: neonMock }));
vi.mock('$env/dynamic/public', () => ({ env: publicEnv }));

import * as editorApi from './editor/api/+server';
import * as datagridApi from './datagrid/api/+server';

type Handler = (event: never) => Promise<Response>;
type User = { id: string; email: string } | null;

const signedIn = { id: 'user-1', email: 'someone@example.com' };
const demoUser = { id: 'demo-1', email: 'tester@test.com' };

/** Runs a handler, and gives the status whether it was returned or thrown. */
async function statusOf(handler: unknown, method: string, path: string, user: User, body?: unknown) {
	const url = new URL(`http://localhost${path}`);
	const request = new Request(url, { method, body: body ? JSON.stringify(body) : undefined });
	const event = { url, request, locals: { user, session: null } } as never;
	try {
		return (await (handler as Handler)(event)).status;
	} catch (err) {
		if (err && typeof err === 'object' && 'status' in err) return err.status;
		throw err;
	}
}

beforeEach(() => {
	publicEnv.PUBLIC_DEMO_AUTH = 'true';
	publicEnv.PUBLIC_DEMO_USER_EMAIL = demoUser.email;
	vi.stubEnv('DATABASE_URL', 'postgresql://user:secret@db.example.com/db');
	for (const level of ['log', 'warn', 'error'] as const) vi.spyOn(console, level).mockImplementation(() => {});
	sqlMock.mockResolvedValue([{ id: 1 }]);
});

afterEach(() => {
	vi.unstubAllEnvs();
	vi.restoreAllMocks();
	neonMock.mockClear();
});

describe.each([
	['POST', '/editor/api', editorApi.POST, { heading: 'x' }],
	['PUT', '/editor/api', editorApi.PUT, { id: 1, heading: 'x' }],
	['DELETE', '/editor/api?id=1', editorApi.DELETE, undefined],
	['POST', '/datagrid/api', datagridApi.POST, { firstName: 'x' }],
	['PUT', '/datagrid/api', datagridApi.PUT, { id: 1, firstName: 'x' }],
	['DELETE', '/datagrid/api?id=1', datagridApi.DELETE, undefined],
	['DELETE', '/datagrid/api?ids=1,2', datagridApi.DELETE, undefined]
])('%s %s', (method, path, handler, body) => {
	it('answers 401 when signed out, without touching the database', async () => {
		expect(await statusOf(handler, method, path, null, body)).toBe(401);
		expect(neonMock).not.toHaveBeenCalled();
	});

	it('answers 403 for the public demo account, without touching the database', async () => {
		expect(await statusOf(handler, method, path, demoUser, body)).toBe(403);
		expect(neonMock).not.toHaveBeenCalled();
	});

	it('lets a signed-in user past the check', async () => {
		expect([401, 403]).not.toContain(await statusOf(handler, method, path, signedIn, body));
	});
});

it('anyone can still read', async () => {
	expect(await statusOf(datagridApi.GET, 'GET', '/datagrid/api', null)).toBe(200);
	expect(await statusOf(editorApi.GET, 'GET', '/editor/api', null)).toBe(200);
});
