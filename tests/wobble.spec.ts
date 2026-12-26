import { expect, test, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/wobble', { waitUntil: 'networkidle' });
	await page.locator('.study').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	// Arriving makes it wobble too, so let it settle first.
	await expect.poll(() => page.locator('.leaning').evaluateAll((all) => all.every((el) => !(el as HTMLElement).style.transform))).toBe(true);
}

/** Scrolls quickly, and gives how far the top leaned on every frame until it stopped. More than 0 is to the right. */
const fling = (page: Page, box: string | null, by: number, wobbler: string) =>
	page.evaluate(
		async ([box, by, wobbler]) => {
			const scroller = box ? document.querySelector(box)! : document.scrollingElement!;
			const el = document.querySelector<HTMLElement>(`${wobbler} .leaning`)!;
			const leans: number[] = [];
			const start = performance.now();
			while (performance.now() - start < 6000) {
				if (performance.now() - start < 200) scroller.scrollBy({ top: by, behavior: 'instant' });
				await new Promise(requestAnimationFrame);
				leans.push(-new DOMMatrix(getComputedStyle(el).transform).c * el.offsetHeight);
				if (performance.now() - start > 400 && !el.style.transform) break;
			}
			return leans;
		},
		[box, by, wobbler] as const
	);

test('it leans one way going down and the other going up, then settles upright', async ({ page }) => {
	await open(page);
	const down = await fling(page, '.study', 20, '.study');
	expect(Math.max(...down)).toBeGreaterThan(25); // Enough to notice.
	expect(Math.max(...down)).toBeGreaterThan(-Math.min(...down)); // Right first,
	expect(Math.min(...down)).toBeLessThan(-5); // then it goes too far coming back.
	expect(down.at(-1)).toBeCloseTo(0);

	const up = await fling(page, '.study', -20, '.study');
	expect(Math.min(...up)).toBeLessThan(-25);
	expect(-Math.min(...up)).toBeGreaterThan(Math.max(...up));
	expect(up.at(-1)).toBeCloseTo(0);
});

test('it wobbles when the whole page scrolls too, but small things never fold flat', async ({ page }) => {
	await open(page);
	const leans = await fling(page, null, 20, '.street');
	expect(Math.max(...leans)).toBeGreaterThan(5);
	const height = await page.locator('.street .leaning').first().evaluate((el) => (el as HTMLElement).offsetHeight);
	expect(Math.max(...leans)).toBeLessThan(height);
});

test('with less motion, it stands perfectly still', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	expect((await fling(page, '.study', 20, '.study')).every((lean) => lean === 0)).toBe(true);
});

test('the page never scrolls sideways, even on a small phone with large text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	const widest = page.evaluate(async () => {
		let most = 0;
		const start = performance.now();
		while (performance.now() - start < 1500) {
			await new Promise(requestAnimationFrame);
			most = Math.max(most, document.documentElement.scrollWidth - innerWidth);
		}
		return most;
	});
	await fling(page, null, 20, '.study');
	expect(await widest).toBeLessThanOrEqual(0);
	expect(await page.locator('.book').evaluateAll((all) => all.filter((el) => el.scrollWidth > el.clientWidth).length)).toBe(0);
});

test('links to VelocityCurl, its old name, still lead here', async ({ page }) => {
	await page.goto('/velocitycurl');
	await expect(page).toHaveURL('/wobble');
});
