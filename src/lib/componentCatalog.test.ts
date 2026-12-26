import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
	componentCatalogEntries,
	componentCount,
	catalogShellPropsForSlug,
	getCatalogEntryByHref,
	getShelfNavigation,
	isCatalogComponentPath,
	themeSupportLabel
} from './componentCatalog';

describe('componentCatalog agent metadata', () => {
	it('keeps the flattened registry in sync with the visible component count', () => {
		expect(componentCatalogEntries).toHaveLength(componentCount);
		expect(new Set(componentCatalogEntries.map(({ item }) => item.href)).size).toBe(componentCount);
	});

	it('finds component entries by route path without query strings or trailing slashes', () => {
		const entry = getCatalogEntryByHref('/paintchart/?preview=true');

		expect(entry?.item.name).toBe('PaintChart');
		expect(entry?.item.dependencies).toEqual([]);
		expect(entry?.item.themeSupport).toBe('dual');
		expect(isCatalogComponentPath('/paintchart')).toBe(true);
		expect(isCatalogComponentPath('/not-a-template')).toBe(false);
	});

	it('derives previous and next component links inside the current shelf', () => {
		const sidebar = getShelfNavigation('/sidebar');
		const navbar = getShelfNavigation('/navbar');
		const speedDial = getShelfNavigation('/speeddial/');
		const shell = catalogShellPropsForSlug('/navbar');

		expect(sidebar?.shelf).toBe('Navigation & Shell');
		expect(sidebar?.index).toBe(1);
		expect(sidebar?.previous).toBeUndefined();
		expect(sidebar?.next?.name).toBe('Navbar');
		expect(sidebar?.next?.href).toBe('/navbar');

		expect(navbar?.index).toBe(2);
		expect(navbar?.previous?.name).toBe('Sidebar');
		expect(navbar?.next?.name).toBe('SpeedDial');

		expect(speedDial?.previous?.name).toBe('Navbar');
		expect(speedDial?.next?.name).toBe('FloatingDock');

		expect(shell?.props.shelfNavigation?.next?.name).toBe('SpeedDial');
		expect(getShelfNavigation('/not-a-template')).toBeUndefined();
	});

	it('records non-standard source and docs paths for component families', () => {
		const forms = getCatalogEntryByHref('/forms');
		const maps = getCatalogEntryByHref('/maps');

		expect(forms?.item.source).toBe('src/lib/components/forms/FormField.svelte');
		expect(forms?.item.docs).toBe('src/lib/components/forms/Forms.md');
		expect(forms?.item.relatedFiles).toContain('src/lib/components/forms/TextField.svelte');
		expect(maps?.item.dependencies).toEqual(['leaflet', '@types/leaflet']);
		expect(maps?.item.usage).toContain('MapMarkers');
	});

	it('keeps audit-priority rows explicit enough for agent copy prompts', () => {
		const priorityRows = [
			{ href: '/readingtoc', usage: 'ReadingTOC', hint: /anchor links/i },
			{ href: '/holdtoconfirm', usage: 'HoldToConfirm', hint: /keyboard parity/i },
			{ href: '/codeblock', usage: 'CodeBlock', hint: /tokenizer/i },
			{ href: '/confettiburst', usage: 'ConfettiBurst', hint: /it is decoration/i },
			{ href: '/cardstack', usage: 'CardStack', hint: /copy the component by itself/i },
			{ href: '/expandingcard', usage: 'ExpandingCard', hint: /reduced motion/i },
			{ href: '/magiccard', usage: 'MagicCard', hint: /follows the pointer/i },
			{ href: '/marquee', usage: 'Marquee', hint: /loadTestimonialsWithSource/i },
			{ href: '/sankey', usage: 'ExpandableSankey', hint: /smallest amounts/i }
		];

		for (const row of priorityRows) {
			const entry = getCatalogEntryByHref(row.href);

			expect(entry?.item.usage).toContain(row.usage);
			expect(entry?.item.agentHint).toMatch(row.hint);
			expect(entry?.item.relatedFiles.length).toBeGreaterThan(0);
		}
	});

	it('exposes CardStackMotionFlip as its own discovery surface', () => {
		const entry = getCatalogEntryByHref('/cardstackmotionflip');

		expect(entry?.item.name).toBe('CardStackMotionFlip');
		expect(entry?.item.source).toBe('src/lib/components/CardStackMotionFlip.svelte');
		expect(entry?.item.demo).toBe('src/routes/cardstackmotionflip/+page.svelte');
		expect(entry?.item.themeSupport).toBe('dual');
		expect(entry?.item.agentHint).toMatch(/dragging either way/i);
	});

	it('records that the Sankey is one file with nothing to install', () => {
		const entry = getCatalogEntryByHref('/sankey');

		expect(entry?.item.source).toBe('src/lib/components/ExpandableSankey.svelte');
		expect(entry?.item.docs).toBe('src/lib/components/Sankey.md');
		expect(entry?.item.dependencies).toEqual([]);
		expect(entry?.item.files).toEqual([]);
		expect(entry?.item.themeSupport).toBe('dual');
	});

	it('promotes data-backed card and editor rows to source-aware metadata', () => {
		const expandingCard = getCatalogEntryByHref('/expandingcard');
		const editor = getCatalogEntryByHref('/editor');

		expect(expandingCard?.item.relatedFiles).toContain('src/lib/server/expandingCards.ts');
		expect(expandingCard?.item.themeSupport).toBe('dual');
		expect(expandingCard?.item.agentHint).toMatch(/bgColor/);
		expect(editor?.item.source).toBe('src/lib/components/Editor.svelte');
		expect(editor?.item.relatedFiles).toContain('src/lib/server/editorData.ts');
		// The example must work on a fresh app with no server behind it: the
		// saved entry stays on the page instead of being posted to an API route.
		expect(editor?.item.usage).toContain('onSave={handleSave}');
		expect(editor?.item.usage).toContain('saved.push(data)');
		expect(editor?.item.usage).not.toContain('fetch(');
	});

	it('provides the metadata needed by the shared AgentPromptCopy block', () => {
		const entry = getCatalogEntryByHref('/portfolio-photographer');

		expect(entry).toBeDefined();
		expect(entry?.item.source).toBe('src/lib/components/PortfolioPhotographer.svelte');
		expect(entry?.item.demo).toBe('src/routes/portfolio-photographer/+page.svelte');
		expect(entry?.item.dependencies).toEqual([]);
		expect(entry?.item.usage).toContain('<PortfolioPhotographer');
		expect(entry?.item.files).toContain('src/lib/components/Marquee.svelte');
	});

	it('labels light-only and dual theme support for the visual audit trail', () => {
		expect(themeSupportLabel('light')).toBe('Light mode');
		expect(themeSupportLabel('dual')).toBe('Light and dark mode');
	});

	it('points every entry at a real WebP screenshot in static/ComponentScreenshots', () => {
		// Hand-drawn SVG placeholders slipped into the catalogue once, and every
		// capture has since been converted to WebP — real WebP captures only.
		const problems = componentCatalogEntries.flatMap(({ item }) => {
			const issues: string[] = [];
			if (!item.screenshot.startsWith('/ComponentScreenshots/')) {
				issues.push(`${item.name}: screenshot outside /ComponentScreenshots (${item.screenshot})`);
			}
			if (!/\.webp$/i.test(item.screenshot)) {
				issues.push(`${item.name}: screenshot must be a WebP capture, not ${item.screenshot}`);
			}
			if (!existsSync(resolve('static', `.${item.screenshot}`))) {
				issues.push(`${item.name}: missing file static${item.screenshot}`);
			}
			return issues;
		});

		expect(problems).toEqual([]);
	});

	it('shelves Lightbox with the other media components', () => {
		expect(getCatalogEntryByHref('/lightbox')?.category.name).toBe('Media & Portfolio');
	});

	it('imports every component its example uses, so the example works when pasted', () => {
		const missing = componentCatalogEntries
			.filter(({ item }) => item.source.endsWith('.svelte') && !item.source.includes('/routes/'))
			.flatMap(({ item }) => {
				const example = item.usage.replace(/<!--[\s\S]*?-->/g, '');
				const script = example.match(/<script[\s\S]*?<\/script>/)?.[0] ?? '';
				const used = [...example.replace(script, '').matchAll(/<([A-Z]\w*)/g)].map(([, name]) => name);
				return [...new Set(used)]
					.filter((name) => !new RegExp(`import [^;]*\\b${name}\\b`).test(script))
					.map((name) => `${item.name}: ${name}`);
			});

		expect(missing).toEqual([]);
	});

	it('points every entry at a docs file that exists on disk', () => {
		const missing = componentCatalogEntries
			.filter(({ item }) => !existsSync(resolve(item.docs)))
			.map(({ item }) => `${item.name}: ${item.docs}`);

		expect(missing).toEqual([]);
	});
});
