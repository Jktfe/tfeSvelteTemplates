import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Svelte 5.63 and newer warn that `{@const ...}` is deprecated in runes mode, and the
 * older Svelte our own app uses never shows it. People who paste a component into a
 * fresh project get the newest Svelte, so they would see a wall of yellow text we can't.
 * Work the values out in the script instead, which both old and new versions accept.
 *
 * These few are still to be done (each is being rebuilt by someone else, or waits on a
 * fix of theirs). Take a name off this list when its file is clean; never add one.
 */
const STILL_TO_DO = new Set<string>([]);

const root = dirname(fileURLToPath(import.meta.url));

function svelteFiles(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) return svelteFiles(path);
		return name.endsWith('.svelte') && !name.includes('.test.') ? [path] : [];
	});
}

describe('no {@const} tags in the components', () => {
	const offenders = svelteFiles(root)
		.filter((file) => /\{@const\s/.test(readFileSync(file, 'utf8')))
		.map((file) => relative(root, file));

	it('only the listed files still use one', () => {
		expect(offenders.filter((file) => !STILL_TO_DO.has(file))).toEqual([]);
	});

	it('the list has no file that is already clean', () => {
		expect([...STILL_TO_DO].filter((file) => !offenders.includes(file))).toEqual([]);
	});
});
