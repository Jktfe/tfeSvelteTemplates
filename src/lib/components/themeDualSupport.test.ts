/**
 * Dual-theme regression tests for the second theming wave.
 *
 * Each component below used to render light-only chrome. These tests pin
 * the pieces that make it follow the light and dark themes (docs/THEMING.md),
 * so a future edit can't quietly drop the dark colours or fix a colour that
 * has to change.
 */
import { describe, expect, it } from 'vitest';
import { getCatalogEntryByHref } from '$lib/componentCatalog';

import geoMap from './GeoMap.svelte?raw';
import mapBasic from './MapBasic.svelte?raw';
import mapMarkers from './MapMarkers.svelte?raw';
import mapSearch from './MapSearch.svelte?raw';
import mapLocateMe from './MapLocateMe.svelte?raw';
import holoCard from './HoloCard.svelte?raw';
import expandingCard from './ExpandingCard.svelte?raw';

const everyComponent = import.meta.glob<string>('./**/*.svelte', {
	query: '?raw',
	import: 'default',
	eager: true
});

const flippingSources: Record<string, string> = {
	InteractiveCards: everyComponent['./InteractiveCards.svelte'],
	GeoMap: geoMap,
	MapBasic: mapBasic,
	MapMarkers: mapMarkers,
	MapSearch: mapSearch,
	MapLocateMe: mapLocateMe,
	ExpandingCard: expandingCard
};

/** The <style> block with every custom-property declaration line removed. */
function styleRulesWithoutTokenDeclarations(source: string): string {
	const start = source.indexOf('<style>');
	const end = source.lastIndexOf('</style>');
	return source
		.slice(start, end)
		.split('\n')
		.filter((line) => !/^\s*--[\w-]+\s*:/.test(line))
		.join('\n');
}

describe('dual-theme components ship a dark-scheme flip', () => {
	for (const [name, source] of Object.entries(flippingSources)) {
		it(`${name} has dark colours`, () => {
			expect(source).toContain('light-dark(');
			expect(source).toContain(":global([data-theme='dark'])");
		});
	}

	it('no component follows only the system setting', () => {
		const systemOnly = Object.entries(everyComponent)
			.filter(([, source]) => source.includes('@media (prefers-color-scheme'))
			.map(([file]) => file);
		expect(systemOnly).toEqual([]);
	});

	it('HoloCard documents why it has no chrome to flip and exposes effect tokens', () => {
		expect(holoCard).toContain('no chrome of its own');
		expect(holoCard).toContain('--holo-foil-blend');
		expect(holoCard).toContain('mix-blend-mode: var(--holo-foil-blend)');
	});
});

describe('chrome colours route through tokens instead of literals', () => {
	it('Map components no longer paint white/#f0f0f0 chrome directly', () => {
		for (const source of [mapBasic, mapMarkers, mapSearch]) {
			const rules = styleRulesWithoutTokenDeclarations(source);
			expect(rules).not.toMatch(/background(-color)?:\s*(white|#fff\b|#ffffff|#f0f0f0|#f5f5f5)/);
			expect(rules).not.toMatch(/\bcolor:\s*#(333|666|555)\b/);
		}
	});

	it('Map components theme Leaflet popups and attribution', () => {
		expect(mapSearch).toContain('<MapBasic ');
		expect(mapLocateMe).toContain('<MapBasic ');
		expect(mapMarkers).toContain('<MapBasic ');
		// MapBasic holds the popup and credit colours for every map built on it.
		expect(mapBasic).toContain(':global(.leaflet-popup-content-wrapper)');
		expect(mapBasic).toContain(':global(.leaflet-control-attribution)');
	});

	it('GeoMap distinguishes land from missing data in both themes', () => {
		expect(geoMap).toContain('fill: var(--geo-land-fill)');
		expect(geoMap).toContain('fill: var(--geo-no-data)');
	});
});

it('MapLocateMe colours its accuracy circle in CSS', () => {
	expect(mapLocateMe).toContain("className: 'accuracy-circle'");
	expect(mapLocateMe).toContain('stroke: var(--mlm-accuracy-circle)');
});

describe('catalogue theme support', () => {
	const dualRoutes = [
		'/maps',
		'/maps/location',
		'/geo',
		'/holocard',
		'/expandingcard'
	];

	for (const href of dualRoutes) {
		it(`${href} is marked dual`, () => {
			expect(getCatalogEntryByHref(href)?.item.themeSupport).toBe('dual');
		});
	}
});
