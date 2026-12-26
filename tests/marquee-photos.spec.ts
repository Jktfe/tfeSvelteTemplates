import { expect, test } from '@playwright/test';

test('photos of any shape sit side by side, all the same height', async ({ page }) => {
	await page.goto('/marquee', { waitUntil: 'networkidle' });
	const photos = page.locator('.film .tfe-marquee-group:not(.tfe-marquee-copy) img');
	await expect(photos).toHaveCount(6);
	const boxes = await photos.evaluateAll((all) => all.map((img) => {
		const { left, right, top, width, height } = img.getBoundingClientRect();
		return { left, right, top, width, height, loaded: (img as HTMLImageElement).naturalWidth > 0, alt: img.getAttribute('alt') };
	}));
	for (const [i, box] of boxes.entries()) {
		expect(box.loaded).toBe(true);
		expect(box.alt).toBeTruthy();
		expect(box.height).toBeCloseTo(boxes[0].height, 0);
		expect(box.top).toBeCloseTo(boxes[0].top, 0);
		if (i) expect(box.left - boxes[i - 1].right).toBeCloseTo(16, 0);
	}
	expect(boxes[3].width).toBeGreaterThan(boxes[4].width * 2); // A wide one next to a tall one.
});

test('the button stops the row, and starts it again', async ({ page }) => {
	await page.goto('/marquee', { waitUntil: 'networkidle' });
	const section = page.locator('.film');
	await section.getByRole('button', { name: 'Pause motion' }).click();
	await expect(section.locator('.tfe-marquee-track')).toHaveCSS('animation-name', 'none');
	await section.getByRole('button', { name: 'Resume motion' }).click();
	await expect(section.locator('.tfe-marquee-track')).not.toHaveCSS('animation-name', 'none');
});

test('the pause button is big enough for a thumb', async ({ page, isMobile }) => {
	test.skip(!isMobile, 'This needs a touch screen.');
	await page.goto('/marquee', { waitUntil: 'networkidle' });
	const box = (await page.locator('.film').getByRole('button').boundingBox())!;
	expect(box.height).toBeGreaterThanOrEqual(44);
});

test('Resume works from the keyboard, straight away', async ({ page }) => {
	await page.goto('/marquee', { waitUntil: 'networkidle' });
	const section = page.locator('.film');
	const photos = () => section.locator('.tfe-marquee-track').evaluate((el) => el.getAnimations()[0]?.playState ?? 'none');
	await section.getByRole('button').focus();
	await page.keyboard.press('Enter');
	await expect.poll(photos).toBe('none');
	await page.keyboard.press('Enter');
	await expect.poll(photos).toBe('running');
});

test('without JavaScript, the row scrolls to every photo, and there is no button', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/marquee');
	const last = page.locator('.film img').last();
	await last.scrollIntoViewIfNeeded();
	await expect(last).toBeInViewport({ ratio: 0.5 });
	await expect(page.locator('.film button')).toBeHidden();
	await context.close();
});
