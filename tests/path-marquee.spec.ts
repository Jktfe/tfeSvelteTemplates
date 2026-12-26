import { expect, test, type Page } from '@playwright/test';

const arrows = (page: Page) => page.getByRole('group', { name: 'Coloured arrows' });

async function open(page: Page) {
	await page.goto('/pathmarquee');
	await arrows(page).scrollIntoViewIfNeeded();
	// The stage is scaled to fit only once the script has run.
	await expect.poll(() => arrows(page).locator('ul').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a)).not.toBe(1);
}

const speeds = (page: Page) =>
	arrows(page).evaluate((el) => [...new Set([...el.querySelectorAll('li')].map((li) => li.getAnimations()[0].playbackRate))]);

/** How far, in pixels, each item's centre is from the drawn line. */
const distances = (page: Page) =>
	arrows(page).evaluate((el) => {
		const path = el.querySelector('path')!;
		const toScreen = path.getScreenCTM()!;
		const points = Array.from({ length: 1500 }, (_, i) =>
			path.getPointAtLength((i / 1500) * path.getTotalLength()).matrixTransform(toScreen));
		return [...el.querySelectorAll('li')].map((li) => {
			const box = li.getBoundingClientRect();
			const x = box.x + box.width / 2;
			const y = box.y + box.height / 2;
			return Math.min(...points.map((p) => Math.hypot(p.x - x, p.y - y)));
		});
	});

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'no-preference' }));

test('items sit on the line and keep moving', async ({ page }) => {
	await open(page);
	expect(Math.max(...(await distances(page)))).toBeLessThan(2);
	const item = arrows(page).locator('li').first();
	const before = await item.boundingBox();
	await expect.poll(async () => {
		const now = await item.boundingBox();
		return Math.hypot(now!.x - before!.x, now!.y - before!.y);
	}).toBeGreaterThan(20);
	expect(Math.max(...(await distances(page)))).toBeLessThan(2);
});

test('pause glides to a stop, and resume starts from the same place', async ({ page }) => {
	await open(page);
	const root = page.locator('.path-marquee').filter({ has: arrows(page) });
	await root.getByRole('button', { name: 'Pause motion' }).click();
	await page.mouse.move(0, 0);
	await expect.poll(() => speeds(page)).toEqual([0]);
	const item = arrows(page).locator('li').first();
	const stopped = await item.boundingBox();
	await page.waitForTimeout(400);
	expect(await item.boundingBox()).toEqual(stopped);
	await root.getByRole('button', { name: 'Resume motion' }).click();
	await page.mouse.move(0, 0);
	await expect.poll(() => speeds(page)).toEqual([1]);
});

test('slows down under the mouse', async ({ page, isMobile }) => {
	test.skip(isMobile, 'phones have no mouse');
	await open(page);
	await arrows(page).hover();
	await expect.poll(() => speeds(page)).toEqual([0.25]);
	await page.mouse.move(0, 0);
	await expect.poll(() => speeds(page)).toEqual([1]);
});

test('a new line stays paused', async ({ page }) => {
	await open(page);
	const root = page.locator('.path-marquee').filter({ has: arrows(page) });
	await root.getByRole('button', { name: 'Pause motion' }).click();
	await expect.poll(() => speeds(page)).toEqual([0]);
	await page.getByRole('combobox', { name: /^Line/ }).selectOption('Wave');
	await expect.poll(async () => Math.max(...(await distances(page)))).toBeLessThan(2);
	expect(await speeds(page)).toEqual([0]);
});

test('stays still, spread along the line, with reduced motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	const all = () => arrows(page).locator('li').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().x)));
	const before = await all();
	await page.waitForTimeout(400);
	expect(await all()).toEqual(before);
	expect(new Set(before).size).toBeGreaterThan(8);
	expect(Math.max(...(await distances(page)))).toBeLessThan(2);
});

test('fits the screen', async ({ page }) => {
	await open(page);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
	test(`Tab always shows the link it reaches, with motion set to ${reducedMotion}`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion });
		await open(page);
		const gallery = page.getByRole('group', { name: 'Pictures' });
		const links = gallery.getByRole('link');
		await expect(links).toHaveCount(7);
		await links.first().focus(); // moved here by script, so the next line makes it a keyboard visit
		await page.keyboard.press('Shift');
		for (let i = 0; i < 7; i++) {
			await links.nth(i).focus();
			await expect(links.nth(i)).toBeFocused();
			expect(await links.nth(i).evaluate((link) => {
				const item = link.getBoundingClientRect();
				const box = link.closest('[role=group]')!.getBoundingClientRect();
				const [x, y] = [item.x + item.width / 2, item.y + item.height / 2];
				return {
					visible: link.matches(':focus-visible'),
					centred: Math.hypot(x - box.x - box.width / 2, y - box.y - box.height / 2) < 2,
					onTop: link.contains(document.elementFromPoint(x, y))
				};
			})).toEqual({ visible: true, centred: true, onTop: true });
		}
		await links.last().blur();
		await expect.poll(() => gallery.locator('li').last().evaluate((el) => getComputedStyle(el).offsetPath)).not.toBe('none');
	});
}

test('links in the extra copies can be clicked, but Tab skips them', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	const gallery = page.getByRole('group', { name: 'Pictures' });
	await gallery.scrollIntoViewIfNeeded();
	const copies = gallery.locator('li[aria-hidden] a');
	await expect(copies).toHaveCount(7);
	expect(await copies.evaluateAll((links) => links.map((link) => (link as HTMLElement).tabIndex))).toEqual(Array(7).fill(-1));
	// Click the first copy that nothing covers.
	const spot = await copies.evaluateAll((links) => {
		for (const link of links) {
			const box = link.getBoundingClientRect();
			const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
			if (link.contains(document.elementFromPoint(x, y))) return { x, y, href: (link as HTMLAnchorElement).href };
		}
	});
	await page.mouse.click(spot!.x, spot!.y);
	await expect(page).toHaveURL(spot!.href);
});

test('items added later are evenly spaced with the rest', async ({ page }) => {
	await open(page);
	const slider = page.getByRole('slider', { name: /^Colours/ });
	await slider.fill('3');
	await expect(arrows(page).locator('li')).toHaveCount(9);
	await page.waitForTimeout(700); // so a late start would show
	await slider.fill('5');
	await expect(arrows(page).locator('li')).toHaveCount(15);
	const gaps = await arrows(page).evaluate((el) => {
		const places = [...el.querySelectorAll('li')].map((li) => parseFloat(getComputedStyle(li).offsetDistance)).sort((a, b) => a - b);
		return places.map((place, i) => (i ? place - places[i - 1] : place + 100 - places.at(-1)!));
	});
	for (const gap of gaps) expect(gap).toBeCloseTo(100 / 15, 0);
});
