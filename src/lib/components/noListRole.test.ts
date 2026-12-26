import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Safari stops announcing a list as a list once its bullets are taken away, so a
 * screen reader user loses "list, 5 items". `role="list"` gives it back.
 *
 * Nothing to do for a list that is hidden from screen readers, already has a role,
 * or sits inside a <nav>, where Safari leaves it alone.
 */
const LEFT_ALONE = [
	// Its lists are written in a snippet, and only ever shown inside a <nav>.
	'Sidebar.svelte: <ul>'
];

const root = dirname(fileURLToPath(import.meta.url));

function svelteFiles(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) return svelteFiles(path);
		return name.endsWith('.svelte') && !name.includes('.test.') ? [path] : [];
	});
}

/** The opening tags of the lists in one component that have lost their bullets and their meaning. */
function silentLists(source: string): string[] {
	const without = (text: string, pattern: RegExp) => text.replace(pattern, '');
	const styles = without((source.match(/<style[\s\S]*?<\/style>/g) ?? []).join(''), /\/\*[\s\S]*?\*\//g);
	const markup = without(source, /<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/g);
	if (!/list-style(-type)?:\s*none/.test(styles) && !/\blist-none\b/.test(markup)) return [];

	// A whole opening tag, allowing for ">" inside quotes and {braces}.
	const tags = markup.matchAll(/<(ul|ol)\b(?:[^>"{]|"[^"]*"|\{(?:[^{}]|\{[^{}]*\})*\})*>/g);
	return [...tags]
		.filter(({ 0: tag, index }) => {
			const before = markup.slice(0, index);
			const inNav = before.split(/<nav\b/).length > before.split('</nav>').length;
			return !inNav && !/\srole=|\saria-hidden="true"/.test(tag);
		})
		.map(([tag]) => tag.replace(/\s+/g, ' '));
}

describe('lists without bullets still say they are lists', () => {
	const offenders = svelteFiles(root).flatMap((file) =>
		silentLists(readFileSync(file, 'utf8')).map((tag) => `${relative(root, file)}: ${tag}`)
	);

	it('every one has role="list"', () => {
		expect(offenders.filter((found) => !LEFT_ALONE.includes(found))).toEqual([]);
	});

	it('everything left alone is still there', () => {
		expect(LEFT_ALONE.filter((found) => !offenders.includes(found))).toEqual([]);
	});
});
