/**
 * Every "Copy install prompt" must name everything a component needs.
 *
 * This reads each component's real imports, follows them from file to file,
 * and compares what it finds with the catalogue. Add an import and forget the
 * catalogue, and the test names the missing file or package.
 */
import { describe, expect, it } from 'vitest';
import { componentCatalogEntries, installCommands } from './componentCatalog';

const sources = import.meta.glob<string>(
	['/src/lib/**/*.{svelte,ts}', '/src/routes/**/*.svelte', '!/src/**/*.test.*'],
	{ query: '?raw', import: 'default', eager: true }
);

/** Everything a file imports, ignoring examples inside comments. */
function importsIn(code: string): { path: string; typeOnly: boolean }[] {
	const withoutComments = code
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/\/\*[\s\S]*?\*\//g, '')
		.replace(/^\s*\/\/.*$/gm, '');
	const paths = /(?:from\s+|import\s+|import\(\s*)['"]([^'"\n]+)['"]/g;
	// "import type … from" disappears when the code is built.
	const typePaths = /(?:import|export)\s+type\s[^'";]*?from\s+['"]([^'"\n]+)['"]/g;
	const runtime = [...withoutComments.replace(typePaths, '').matchAll(paths)];
	const types = [...withoutComments.matchAll(typePaths)];
	return [
		...runtime.map((match) => ({ path: match[1], typeOnly: false })),
		...types.map((match) => ({ path: match[1], typeOnly: true }))
	];
}

/** Turn an import into the path of a file in this repository. */
function resolve(path: string, importedBy: string): string {
	const url = /^[$#]lib\//.test(path)
		? new URL(`file:///src/lib/${path.slice(5)}`)
		: new URL(path, `file:///${importedBy}`);
	const base = url.pathname;
	const found = [base, `${base}.ts`, `${base}/index.ts`].find((option) => option in sources);
	if (!found) throw new Error(`${importedBy} imports ${path}, which was not found`);
	return found.slice(1);
}

function whatItNeeds(source: string, usage: string) {
	const files = new Set<string>();
	const packages = new Set<string>();
	const typePackages = new Set<string>();

	function follow(code: string, file: string) {
		for (const { path, typeOnly } of importsIn(code)) {
			if (/^(svelte|@sveltejs\/kit)(\/|$)|^\$(app|env)\/|\$types$/.test(path)) continue;
			if (/^(\.|[$#]lib\/)/.test(path)) {
				const next = resolve(path, file);
				if (next === source || files.has(next)) continue;
				files.add(next);
				follow(sources[`/${next}`], next);
			} else {
				const parts = path.split('/');
				const name = path.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
				(typeOnly ? typePackages : packages).add(name);
			}
		}
	}

	follow(sources[`/${source}`], source);
	follow(usage, 'src/routes/+page.svelte');
	return { files: [...files].sort(), packages: [...packages], typePackages: [...typePackages] };
}

describe('install prompts name everything a component needs', () => {
	it.each(componentCatalogEntries.map(({ item }) => [item.name, item] as const))('%s', (_, item) => {
		const needs = whatItNeeds(item.source, item.usage);
		const code = item.files.filter((file) => file.startsWith('src/')).sort();
		expect(code, 'files to copy').toEqual(needs.files);

		// "layerchart@^1.0.12" is layerchart.
		const listed = item.dependencies.map((name) => name.replace(/(.)@.*/, '$1'));
		// A types package can stand in for an import only when just its types are used.
		const missing = [
			...needs.packages.filter((name) => !listed.includes(name)),
			...needs.typePackages.filter(
				(name) => !listed.includes(name) && !listed.includes(`@types/${name}`)
			)
		];
		expect(missing, 'packages to install').toEqual([]);

		// A sentence in this list would end up inside a "bun add" command.
		for (const name of item.dependencies) expect(name).toMatch(/^[@\w./^-]+$/);
	});
	it('gives commands that work from the root of another project', () => {
		const map = componentCatalogEntries.find(({ item }) => item.href === '/maps/location')!;
		const lines = installCommands(map.item).split('\n');
		expect(lines[0]).toMatch(/^bun add .*leaflet/);
		expect(lines).toHaveLength(3);
		expect(lines[2]).toContain('-o "src/lib/components/MapBasic.svelte"');
	});
});
