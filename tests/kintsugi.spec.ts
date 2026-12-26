import { expect, test, type Page } from '@playwright/test';

const pictures = (page: Page) => page.locator('.tfe-kintsugi-picture');

async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'no-preference') {
	await page.emulateMedia({ reducedMotion });
	await page.goto('/kintsugi', { waitUntil: 'networkidle' });
}

/** Scrolls until the middle of the second picture is this far down the window: 0 is the top, and 1 is the bottom. */
async function scrollTo(page: Page, down: number) {
	await pictures(page).nth(1).evaluate((el, down) => {
		const { top, height } = el.getBoundingClientRect();
		scrollBy({ top: top + height / 2 - innerHeight * down, behavior: 'instant' });
	}, down);
	await page.waitForTimeout(150);
}

/** Scrolls until the second picture is this far through its trip up the window: 0 is just arriving, and 1 is just gone. */
async function scrollAlong(page: Page, along: number) {
	await pictures(page).nth(1).evaluate((el, along) => {
		const { top, height } = el.getBoundingClientRect();
		scrollBy({ top: top - innerHeight + along * (innerHeight + height), behavior: 'instant' });
	}, along);
	await page.waitForTimeout(150);
}

/** How many pieces are out of place, how many cracks have no gold at all yet, and how many are full of it. */
const state = (page: Page, which = 1) =>
	pictures(page).nth(which).evaluate((el) => ({
		loose: [...el.querySelectorAll('img')].filter((img) => {
			const { transform } = getComputedStyle(img);
			return transform !== 'none' && !new DOMMatrix(transform).isIdentity;
		}).length,
		bare: [...el.querySelectorAll('path')].filter((path) => parseFloat(getComputedStyle(path).strokeDashoffset) >= 1).length,
		gold: [...el.querySelectorAll('path')].filter((path) => parseFloat(getComputedStyle(path).strokeDashoffset) === 0).length
	}));

test('the pieces meet, there’s a pause, and then the gold runs in', async ({ page }) => {
	await open(page);

	await scrollTo(page, 0.85);
	expect(await state(page)).toEqual({ loose: 9, bare: 6, gold: 0 });

	// The pause. It's where the picture is whole, and cracked.
	await scrollAlong(page, 0.38);
	expect(await state(page)).toEqual({ loose: 0, bare: 6, gold: 0 });

	await scrollTo(page, 0.35);
	expect(await state(page)).toEqual({ loose: 0, bare: 0, gold: 6 });

	// And backwards.
	await scrollTo(page, 0.85);
	expect(await state(page)).toEqual({ loose: 9, bare: 6, gold: 0 });
});

test('the gold is finished while you can still see the whole picture', async ({ page }) => {
	for (const [width, height, header] of [[1400, 800, 70], [1000, 700, 70], [800, 450, 0], [375, 667, 70]]) {
		await page.setViewportSize({ width, height });
		await open(page);
		await scrollAlong(page, 0.515);
		expect((await state(page)).gold, `gold, at ${width} by ${height}`).toBe(6);
		const { top, bottom } = await pictures(page).nth(1).evaluate((el) => el.getBoundingClientRect());
		expect(top, `top, at ${width} by ${height}`).toBeGreaterThanOrEqual(header);
		expect(bottom, `bottom, at ${width} by ${height}`).toBeLessThanOrEqual(height);
	}
});

test('no piece ever covers any words, above the picture or below it', async ({ page }) => {
	for (const width of [1600, 1000, 375]) {
		await page.setViewportSize({ width, height: 700 });
		await open(page);
		for (const down of [1.2, 1.1, 1, 0.9, 0.8, 0.7, 0.6]) {
			await scrollTo(page, down);
			// How far the real corners of the pieces stick out above the picture, and how much room is left above its words.
			const { above, room } = await pictures(page).nth(1).evaluate((el) => {
				const box = el.getBoundingClientRect();
				const heights = [...el.querySelectorAll('img')].flatMap((img) => {
					const { clipPath, transform, transformOrigin } = getComputedStyle(img);
					const [x0, y0] = transformOrigin.split(' ').map(parseFloat);
					const corners = [...clipPath.matchAll(/([\d.]+)(?:%|px) ([\d.]+)(?:%|px)/g)];
					return corners.map(([, x, y]) => box.top + y0 + new DOMMatrix(transform).transformPoint({ x: (+x / 100) * box.width - x0, y: (+y / 100) * box.height - y0 }).y);
				});
				return { above: box.top - Math.min(...heights), room: el.nextElementSibling!.getBoundingClientRect().top - Math.max(...heights) };
			});
			expect(above, `above, at ${width} wide and ${down} down`).toBeLessThanOrEqual(1);
			expect(room, `below, at ${width} wide and ${down} down`).toBeGreaterThanOrEqual(0);
		}
	}
});

test('with less motion, every picture is mended already, and still', async ({ page }) => {
	await open(page, 'reduce');
	await scrollTo(page, 0.85);
	expect(await state(page)).toEqual({ loose: 0, bare: 0, gold: 6 });
	expect(await page.locator('.tfe-kintsugi').evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
});

test('the pieces cover the whole picture, with no gaps between them', async ({ page }) => {
	await open(page, 'reduce');
	// Every piece solid white, on black, with the gold taken off. The joins are at most a hair wide.
	await page.addStyleTag({ content: '.tfe-kintsugi-picture { background: black } .tfe-kintsugi-picture img { content: none; filter: brightness(0) invert(1) } .tfe-kintsugi-picture svg { display: none }' });
	for (const which of [0, 1, 2, 3]) {
		await pictures(page).nth(which).scrollIntoViewIfNeeded();
		const shot = (await pictures(page).nth(which).screenshot({ scale: 'css' })).toString('base64');
		const dark = await page.evaluate(async (shot) => {
			const image = new Image();
			image.src = `data:image/png;base64,${shot}`;
			await image.decode();
			const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
			const context = canvas.getContext('2d')!;
			context.drawImage(image, 0, 0);
			// Leaves out the outside edge, where the page can show through.
			const { data } = context.getImageData(3, 3, image.width - 6, image.height - 6);
			let count = 0;
			for (let i = 0; i < data.length; i += 4) if (data[i] < 100) count++;
			return count / (data.length / 4);
		}, shot);
		expect(dark).toBeLessThan(0.002);
	}
});

test('the photographs load, and nothing spills out sideways, even in pieces', async ({ page }) => {
	await open(page);
	expect(await page.locator('.tfe-kintsugi img').evaluateAll((all) => all.every((img) => (img as HTMLImageElement).naturalWidth > 0))).toBe(true);
	for (const down of [1, 0.85, 0.5]) {
		await scrollTo(page, down);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	}
});

/** Takes everything else off the page, and the words off the pictures. */
async function bare(page: Page, count: number) {
	await page.setViewportSize({ width: 390, height: 844 });
	await open(page);
	await page.locator('.tfe-kintsugi').evaluate((all, count) => {
		all.querySelectorAll('figcaption').forEach((words) => words.remove());
		[...all.children].slice(count).forEach((picture) => picture.remove());
		document.body.replaceChildren(all);
	}, count);
}

test('at the very top and bottom of a page, where nobody can scroll further, it’s mended', async ({ page }) => {
	await bare(page, 4);
	expect(await page.evaluate(() => scrollY)).toBe(0);
	await expect.poll(() => state(page, 0)).toEqual({ loose: 0, bare: 0, gold: 6 });
	await expect.poll(async () => (await state(page, 3)).loose).toBe(9);
	await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
	await expect.poll(() => state(page, 3)).toEqual({ loose: 0, bare: 0, gold: 6 });
});

test('on a page too short to scroll, it’s mended', async ({ page }) => {
	await bare(page, 1);
	expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
	await expect.poll(() => state(page, 0)).toEqual({ loose: 0, bare: 0, gold: 6 });
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('the pictures and their words are all there', async ({ page }) => {
		await page.goto('/kintsugi');
		await expect(page.getByRole('img', { name: 'A brown iron teapot' })).toHaveCount(1);
		await expect(page.getByText('Dropped while opening the glue.')).toBeVisible();
	});
});

test('its old address, /picassoportfolio, brings you here', async ({ page }) => {
	await page.goto('/picassoportfolio');
	await expect(page).toHaveURL(/\/kintsugi$/);
});
