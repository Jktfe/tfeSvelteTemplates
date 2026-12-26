import { expect, test, type Page } from '@playwright/test';
import { componentCatalogEntries } from '../src/lib/componentCatalog';
import { blankMapTiles } from './blank-map-tiles';

/*
 * Words hidden for screen readers are usually `position: absolute`. If nothing around them
 * is `position: relative`, they escape from a box that scrolls, and the page grows by
 * thousands of empty pixels. This puts every demo in a box like that to make sure.
 */
const growth = (page: Page) =>
	page.evaluate(() => {
		const demo = document.querySelector('.cp-demo');
		if (!demo) return 0; // The sign-in pages have no demo.
		const box = document.createElement('div');
		const spacer = document.createElement('div');
		spacer.style.height = '9000px';
		box.style.cssText = 'height: 200px; overflow: auto';
		box.append(spacer, ...demo.childNodes);
		document.body.append(box); // Our demo area clips what leaves it, and most people's pages don't.
		const height = () => document.documentElement.scrollHeight;
		const loose = height();
		box.style.position = 'relative'; // Now nothing can escape.
		return loose - height();
	});

test('hidden words stay with their component when it scrolls', async ({ context }, { project }) => {
	test.skip(project.name !== 'chromium', 'Once is enough: this is about how the CSS is written.');
	test.setTimeout(120_000);
	await blankMapTiles(context);
	const paths = [...new Set(componentCatalogEntries.map(({ item }) => item.href))];
	const escaped: string[] = [];
	const visit = async () => {
		const page = await context.newPage();
		for (let path = paths.shift(); path; path = paths.shift()) {
			// A dev server that's just started can drop a page while it gets ready.
			await page.goto(path).catch(() => page.goto(path));
			await page.waitForTimeout(300);
			const grew = await growth(page);
			if (grew > 1) escaped.push(`${path} grew the page by ${grew}px`);
		}
	};
	await Promise.all([visit(), visit(), visit(), visit()]);
	expect(escaped.sort()).toEqual([]);
});
