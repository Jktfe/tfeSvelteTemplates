import { expect, test, type Page } from '@playwright/test';

const white = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="white"/></svg>')}`;

async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'no-preference') {
	await page.emulateMedia({ reducedMotion });
	await page.goto('/cinemareel', { waitUntil: 'networkidle' });
	// Plain white pictures, so all that's left to see is the light.
	await page.locator('.cinema-reel img').evaluateAll((all, white) => all.forEach((img) => ((img as HTMLImageElement).src = white)), white);
}

/** Scrolls until the middle of the second picture is this far down the window: 0 is the top, and 1 is the bottom. */
async function scrollTo(page: Page, down: number) {
	await page.locator('.cinema-reel-screen').nth(1).evaluate((el, down) => {
		const { top, height } = el.getBoundingClientRect();
		scrollBy({ top: top + height / 2 - innerHeight * down, behavior: 'instant' });
	}, down);
	await page.waitForTimeout(150);
}

/** How bright a picture is, from 0 to 255, in its middle and near its two sides. It's the second one, unless you say. */
async function light(page: Page, which = 1) {
	const box = (await page.locator('.cinema-reel-screen').nth(which).boundingBox())!;
	const picture = (await page.screenshot({ scale: 'css' })).toString('base64');
	return page.evaluate(
		async ({ picture, box }) => {
			const image = new Image();
			image.src = `data:image/png;base64,${picture}`;
			await image.decode();
			const canvas = document.createElement('canvas');
			canvas.width = image.width;
			canvas.height = image.height;
			const context = canvas.getContext('2d')!;
			context.drawImage(image, 0, 0);
			const at = (across: number) => context.getImageData(box.x + box.width * across, box.y + box.height / 2, 1, 1).data[0];
			return { middle: at(0.5), left: at(0.04), right: at(0.96) };
		},
		{ picture, box }
	);
}

/**
 * Looks again for a few seconds if the light is wrong. Now and then WebKit's screenshots leave out the animations that
 * follow the page's scroll, and the picture looks fully lit. Films of the same page never show it, so visitors don't see it.
 */
const looks = (page: Page, right: (seen: Awaited<ReturnType<typeof light>>) => void) =>
	expect(async () => right(await light(page))).toPass({ timeout: 4000 });

test('a spotlight finds the picture, then all of it lights up, then it goes dark again', async ({ page }) => {
	await open(page);

	await scrollTo(page, 0.72);
	await looks(page, ({ left, middle, right }) => {
		expect(middle).toBeGreaterThan(200);
		expect(Math.max(left, right)).toBeLessThan(25);
	});

	await scrollTo(page, 0.48);
	await looks(page, ({ left, middle, right }) => expect(Math.min(left, middle, right)).toBeGreaterThan(240));

	await scrollTo(page, 0.2);
	await looks(page, ({ left, right }) => expect(Math.max(left, right)).toBeLessThan(60));

	// And backwards.
	await scrollTo(page, 0.48);
	await looks(page, ({ left }) => expect(left).toBeGreaterThan(240));
});

test('the words are bright, even while their picture is dark', async ({ page }) => {
	await open(page);
	for (const down of [0.85, 0.48, 0.15]) {
		await scrollTo(page, down);
		const words = page.locator('figcaption').nth(1);
		expect(await words.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(244, 239, 230)');
		expect(await words.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
	}
});

test('with less motion, every picture is lit and still', async ({ page }) => {
	await open(page, 'reduce');
	await scrollTo(page, 0.72);
	const { left, middle, right } = await light(page);
	expect(Math.min(left, middle, right)).toBeGreaterThan(240);
	expect(await page.locator('.cinema-reel').evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
});

test('the real photographs load, and nothing spills out sideways', async ({ page }) => {
	await page.goto('/cinemareel', { waitUntil: 'networkidle' });
	expect(await page.locator('.cinema-reel img').evaluateAll((all) => all.map((img) => (img as HTMLImageElement).naturalWidth > 0))).toEqual(Array(5).fill(true));
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

/** Takes everything else off the page, and the words off the pictures. */
async function bare(page: Page, pictures: number) {
	await open(page);
	await page.locator('.cinema-reel').evaluate((reel, pictures) => {
		reel.querySelectorAll('figcaption').forEach((words) => words.remove());
		[...reel.children].slice(pictures).forEach((picture) => picture.remove());
		document.body.replaceChildren(reel);
	}, pictures);
}
const allLit = async (page: Page, which: number) => {
	const { left, middle, right } = await light(page, which);
	return Math.min(left, middle, right) > 240;
};

test('at the very top and bottom of a page, where nobody can scroll further, the lights are up', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await bare(page, 5);
	expect(await page.evaluate(() => scrollY)).toBe(0);
	await expect.poll(() => allLit(page, 0)).toBe(true);
	await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
	await expect.poll(() => allLit(page, 4)).toBe(true);
});

test('on a page too short to scroll, the picture is lit', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await bare(page, 1);
	expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
	await expect.poll(() => allLit(page, 0)).toBe(true);
});
