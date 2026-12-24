/**
 * Stands in for SvelteKit's `$env/dynamic/public` in tests, where SvelteKit
 * isn't running to provide it. A test that needs a value can still vi.mock it.
 */
export const env: Record<string, string | undefined> = process.env;
