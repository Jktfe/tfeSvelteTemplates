import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { getCatalogEntryByHref } from '$lib/componentCatalog';

// MapLive was joined into MapMarkers: one map for showing places, with `editable`
// as the choice that lets visitors add and change pins. These checks stop the old
// name drifting back, and keep Maps and Location as two tabs of one section.

function sourceFiles(dir: string, found: string[] = []): string[] {
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) sourceFiles(path, found);
		else if (/\.(svelte|ts|md)$/.test(name)) found.push(path);
	}
	return found;
}

describe('MapLive joined into MapMarkers', () => {
	it('has no MapLive component left', () => {
		expect(existsSync(resolve('src/lib/components/MapLive.svelte'))).toBe(false);
	});

	it('is not mentioned anywhere in the source', () => {
		const here = 'mapsJoined.test.ts';
		const offenders = sourceFiles(resolve('src'))
			.filter((file) => !file.endsWith(here))
			.filter((file) => /MapLive|map-live/.test(readFileSync(file, 'utf8')));
		expect(offenders).toEqual([]);
	});

	it('shows the editable choice in the catalogue snippet', () => {
		const usage = getCatalogEntryByHref('/maps')?.item.usage ?? '';
		expect(usage).toContain('MapMarkers');
		expect(usage).toContain('editable');
	});
});

describe('Maps and Location as two tabs of one section', () => {
	it('keeps the Location page under /maps', () => {
		expect(getCatalogEntryByHref('/maps/location')?.item.name).toBe('Location');
		expect(existsSync(resolve('src/routes/maps/location/+page.svelte'))).toBe(true);
		expect(existsSync(resolve('src/routes/location/+page.svelte'))).toBe(false);
	});

	it('sends the old /location address to the Location tab', async () => {
		const path = '../../routes/location/+page';
		const { load } = await import(/* @vite-ignore */ path);
		let thrown: { status?: number; location?: string } | undefined;
		try {
			load();
		} catch (error) {
			thrown = error as { status?: number; location?: string };
		}
		expect(thrown?.status).toBe(308);
		expect(thrown?.location).toBe('/maps/location');
	});

	it('has a tab strip with both tabs, marking the one you are on', () => {
		const layout = readFileSync(resolve('src/routes/maps/+layout.svelte'), 'utf8');
		expect(layout).toContain("href: '/maps'");
		expect(layout).toContain("href: '/maps/location'");
		expect(layout).toContain('aria-current');
	});
});
