import { expect, test, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/portfolio-photographer', { waitUntil: 'networkidle' });
	const portfolio = page.locator('.tfe-portfolio');
	// In the middle, as the site's own header covers the top of the page.
	await portfolio.locator('.tfe-portfolio-reel').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await expect(portfolio.locator('.tfe-marquee-window')).toHaveAttribute('data-ready', 'true');
	return portfolio;
}

/** How colourful the page is at some points, from 0 (grey) to 255. */
async function colour(page: Page, points: { x: number; y: number }[]) {
	const picture = (await page.screenshot({ scale: 'css' })).toString('base64');
	return page.evaluate(async ({ picture, points }) => {
		const image = new Image();
		image.src = `data:image/png;base64,${picture}`;
		await image.decode();
		const canvas = document.createElement('canvas');
		canvas.width = image.width;
		canvas.height = image.height;
		const context = canvas.getContext('2d')!;
		context.drawImage(image, 0, 0);
		return points.map(({ x, y }) => {
			const [r, g, b] = context.getImageData(x, y, 1, 1).data;
			return Math.max(r, g, b) - Math.min(r, g, b);
		});
	}, { picture, points });
}

test('photos are grey, and turn to colour inside the lens', async ({ page }) => {
	const portfolio = await open(page);
	// One bright red picture, right across, so it doesn't matter where the row has got to.
	await portfolio.locator('img').evaluateAll((all) => all.forEach((img) => {
		(img as HTMLImageElement).src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="red"/></svg>')}`;
		(img as HTMLElement).style.cssText = 'aspect-ratio: auto; width: 900px; margin-right: -16px';
	}));
	await page.waitForTimeout(300);
	const lens = (await portfolio.locator('.tfe-portfolio-lens').boundingBox())!;
	const row = (await portfolio.locator('.tfe-portfolio-dark').boundingBox())!;
	const middle = lens.x + lens.width / 2;
	const y = row.y + row.height * 0.4;
	const [inside, left, right] = await colour(page, [
		{ x: middle + lens.width * 0.2, y },
		// The corners, as the lens nearly fills a small phone.
		{ x: row.x + 4, y: row.y + 6 },
		{ x: row.x + row.width - 4, y: row.y + 6 }
	]);
	expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('.tfe-portfolio') !== null, { x: row.x + 4, y: row.y + 6 })).toBe(true);
	expect(inside).toBeGreaterThan(200);
	expect(left).toBeLessThan(10);
	expect(right).toBeLessThan(10);
});

test('the lens is round, in the middle, and clear of the button', async ({ page }) => {
	const portfolio = await open(page);
	const lens = (await portfolio.locator('.tfe-portfolio-lens').boundingBox())!;
	const all = (await portfolio.boundingBox())!;
	const button = (await portfolio.getByRole('button').boundingBox())!;
	expect(lens.width).toBeCloseTo(lens.height, 0);
	expect(lens.x + lens.width / 2).toBeCloseTo(all.x + all.width / 2, 0);
	expect(lens.x).toBeGreaterThanOrEqual(all.x);
	expect(lens.y).toBeGreaterThanOrEqual(all.y);
	expect(button.y).toBeGreaterThanOrEqual(lens.y + lens.height - 1);
});

test('one button stops the photos and the lens, and starts them again', async ({ page }) => {
	const portfolio = await open(page);
	const lens = () => portfolio.locator('.tfe-portfolio-marks').evaluate((el) => el.getAnimations()[0]?.playState);
	const photos = () => portfolio.locator('.tfe-marquee-track').evaluate((el) => el.getAnimations().length);
	await expect.poll(lens).toBe('running');
	await portfolio.getByRole('button', { name: 'Pause motion' }).click();
	await expect.poll(lens).toBe('paused');
	expect(await photos()).toBe(0);
	await portfolio.getByRole('button', { name: 'Resume motion' }).click();
	await expect.poll(lens).toBe('running');
	expect(await photos()).toBe(1);
});

test('you can pull the photos along, straight through the lens', async ({ page }) => {
	const portfolio = await open(page);
	const lens = (await portfolio.locator('.tfe-portfolio-lens').boundingBox())!;
	const x = lens.x + lens.width / 2;
	const y = lens.y + lens.height / 2;
	const place = () => portfolio.locator('.tfe-marquee-track').evaluate((el) => el.getBoundingClientRect().x);
	await page.mouse.move(x, y);
	await page.mouse.down();
	const from = await place();
	await page.mouse.move(x - 80, y, { steps: 6 });
	expect(await place()).toBeCloseTo(from - 80, -0.5);
	await page.mouse.up();
});

test('with less motion, everything keeps still and the photos scroll', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/portfolio-photographer', { waitUntil: 'networkidle' });
	const portfolio = page.locator('.tfe-portfolio');
	expect(await portfolio.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
	await expect(portfolio.locator('.tfe-marquee-window')).toHaveCSS('overflow-x', 'auto');
	await expect(portfolio.getByRole('button')).toBeHidden();
});

test('every photo loads, and nothing spills out sideways', async ({ page }) => {
	const portfolio = await open(page);
	const loaded = await portfolio.locator('.tfe-marquee-group:not(.tfe-marquee-copy) img').evaluateAll((all) => all.map((img) => (img as HTMLImageElement).naturalWidth > 0));
	expect(loaded).toEqual(Array(6).fill(true));
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
