import { expect, test, type Page } from '@playwright/test';

const open = (page: Page) => page.goto('/timeline', { waitUntil: 'networkidle' });
const goat = (page: Page) => page.locator('.timeline').first();

test('items wait until someone scrolls to them, and then stay', async ({ page }) => {
	await open(page);
	const last = goat(page).locator('li').last();
	await expect(last).toHaveClass(/waiting/);
	await expect(last.locator('.tfe-timeline-card')).toHaveCSS('opacity', '0');

	await last.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await expect(last).toHaveClass(/arrived/);
	await expect(last.locator('.tfe-timeline-card')).toHaveCSS('opacity', '1');

	await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
	await page.waitForTimeout(300);
	await expect(last).toHaveClass(/arrived/);
});

test('jumping straight to the end leaves nothing hidden on the way back', async ({ page }) => {
	await open(page);
	await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
	await page.waitForTimeout(300);
	for (const item of await goat(page).locator('li').all()) {
		await item.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
		await expect(item.locator('.tfe-timeline-card')).toHaveCSS('opacity', '1');
	}
});

test('cards take turns on each side when there is room, and share one side when there is not', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	const sides = (n: number) =>
		page
			.locator('.timeline')
			.nth(n)
			.locator('li')
			.evaluateAll((items) =>
				items.map((item) => {
					const marker = item.querySelector('.marker')!.getBoundingClientRect();
					const card = item.querySelector('.tfe-timeline-card')!.getBoundingClientRect();
					return card.right <= marker.left ? 'left' : card.left >= marker.right ? 'right' : 'on top of the line';
				})
			);
	const roomy = (await goat(page).boundingBox())!.width >= 36 * 16;
	expect((await sides(0)).slice(0, 4)).toEqual(roomy ? ['left', 'right', 'left', 'right'] : ['right', 'right', 'right', 'right']);
	expect(new Set(await sides(1))).toEqual(new Set(['right']));
});

test('the line goes through the middle of the markers', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	const off = await page.locator('.timeline li:not(:last-child)').evaluateAll((items) =>
		items.map((item) => {
			const box = item.getBoundingClientRect();
			const marker = item.querySelector('.marker')!.getBoundingClientRect();
			const line = getComputedStyle(item, '::before');
			return Math.abs(box.left + parseFloat(line.left) + parseFloat(line.borderLeftWidth) / 2 - marker.left - marker.width / 2);
		})
	);
	expect(off).toHaveLength(10);
	expect(Math.max(...off)).toBeLessThan(1);
});

test('the button gets you out of the house', async ({ page }) => {
	await open(page);
	const house = page.locator('.leaving');
	await expect(house.locator('.later')).toHaveCount(3);
	for (const step of ['Find your keys', 'Go back for your phone', 'Leave the house']) await house.getByRole('button', { name: step }).click();
	await expect(house.locator('.later')).toHaveCount(0);
	await house.getByRole('button', { name: "It's raining. Go back in" }).click();
	await expect(house.locator('.later')).toHaveCount(5);
});

test('with less motion, or on paper, everything is there from the start', async ({ page }) => {
	const faint = () => goat(page).locator('.tfe-timeline-card, .marker').evaluateAll((parts) => parts.filter((part) => getComputedStyle(part).opacity !== '1').length);
	await open(page);
	await expect.poll(faint).toBeGreaterThan(0);
	await page.emulateMedia({ media: 'print' });
	expect(await faint()).toBe(0);
	await page.emulateMedia({ media: 'screen', reducedMotion: 'reduce' });
	expect(await faint()).toBe(0);
});

test('nothing sticks out of a small phone, even with large text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200%; }' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('it fills the space it is given in a flex row', async ({ page }) => {
	await open(page);
	const widths = await goat(page).evaluate((timeline) => {
		const row = document.createElement('div');
		row.style.cssText = 'display: flex; width: 300px';
		timeline.replaceWith(row);
		row.append(timeline);
		const alone = timeline.getBoundingClientRect().width;
		const neighbour = document.createElement('div');
		neighbour.style.cssText = 'flex: none; width: 100px';
		row.append(neighbour);
		return [alone, timeline.getBoundingClientRect().width];
	});
	expect(widths).toEqual([300, 200]);
});

test('its old storyboard page leads here', async ({ page }) => {
	await page.goto('/storyboard/timeline');
	await expect(page).toHaveURL('/timeline');
});
