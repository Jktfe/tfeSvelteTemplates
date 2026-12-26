import { expect, test, type Page } from '@playwright/test';

test('it goes when there is something to show, comes back after, and the keyboard keeps its place', async ({ page }) => {
	await page.goto('/emptystate', { waitUntil: 'networkidle' });
	const empty = page.getByRole('status').filter({ hasText: 'The gallery is empty' });
	await expect(empty).toBeVisible();

	await page.getByRole('button', { name: 'Hang a picture' }).focus();
	await page.keyboard.press('Enter');
	await expect(empty).toHaveCount(0);
	const picture = page.getByRole('img', { name: 'A white goose, looking straight at you' });
	await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

	const down = page.getByRole('button', { name: 'Take it down' });
	await expect(down).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(empty).toBeVisible();
	await expect(page.getByRole('button', { name: 'Hang a picture' })).toBeFocused();
});

test('a search that finds nothing says so, and clearing it goes back to the box', async ({ page }) => {
	await page.goto('/emptystate', { waitUntil: 'networkidle' });
	const box = page.getByLabel('What are you looking for in the shed?');
	await box.fill('kite');
	await expect(page.locator('.es-search li')).toHaveText(['Half a kite']);
	await box.fill('spider');
	await expect(page.getByRole('status').filter({ hasText: 'Not in this shed' })).toContainText('“spider”');
	await page.getByRole('button', { name: 'Clear search' }).click();
	await expect(box).toBeFocused();
	await expect(page.locator('.es-search li')).toHaveCount(7);
});

const biscuits = (page: Page) => page.getByRole('status').filter({ hasText: 'No biscuits' });

for (const theme of ['light', 'dark']) {
	test(`it wears the page's own colours (${theme})`, async ({ page }) => {
		await page.addInitScript((theme) => localStorage.setItem('tfe-theme', theme), theme);
		await page.goto('/emptystate', { waitUntil: 'networkidle' });
		await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
		const [background, words, around] = await biscuits(page).evaluate((el) => [
			getComputedStyle(el).backgroundColor,
			getComputedStyle(el.querySelector('strong, h3')!).color,
			getComputedStyle(el.parentElement!).color
		]);
		expect(background).toBe('rgba(0, 0, 0, 0)');
		expect(words).toBe(around);
	});
}

test('it looks the same on a site with its own .empty-state, and headings of its own', async ({ page }) => {
	await page.goto('/emptystate', { waitUntil: 'networkidle' });
	const before = await biscuits(page).boundingBox();
	await page.addStyleTag({
		content: '.empty-state, .empty-title, .empty-icon, .empty-description { float: left; margin: 30px; padding: 40px; font-size: 40px } h3 { margin: 50px; font-size: 60px }'
	});
	const after = await biscuits(page).boundingBox();
	expect(after!.height).toBe(before!.height);
});

test('it fills a flex row, and long words stay inside', async ({ page }) => {
	await page.goto('/emptystate', { waitUntil: 'networkidle' });
	const [width, spill] = await biscuits(page).evaluate((el) => {
		const row = document.createElement('div');
		row.style.cssText = 'display: flex; width: 300px';
		document.body.append(row);
		row.append(el);
		const width = el.getBoundingClientRect().width;
		el.querySelector('strong, h3')!.textContent = 'Biscuit'.repeat(20);
		return [width, el.scrollWidth - el.clientWidth];
	});
	expect(width).toBe(300);
	expect(spill).toBeLessThanOrEqual(0);
});
