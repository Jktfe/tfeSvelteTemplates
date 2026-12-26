import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Demo pages, fallback data and seeds use our own drawings, never a picture service.
const files = [
	...['avatar', 'avatarstack', 'beforeafter', 'bentogrid', 'domegallery', 'negativedevelop'].map(
		(name) => `src/routes/${name}/+page.svelte`
	),
	'src/lib/constants.ts',
	'database/schema_v2.sql',
	'database/schema_editor.sql'
];

describe('demo pictures', () => {
	it.each(files)('%s points only at pictures we have', (file) => {
		const text = readFileSync(file, 'utf8');
		expect(text.match(/unsplash|pravatar|picsum/gi)).toBeNull();
		for (const path of text.match(/\/img\/demo\/[\w/-]+\.svg/g) ?? []) {
			expect(existsSync(`static${path}`), path).toBe(true);
		}
	});
});
