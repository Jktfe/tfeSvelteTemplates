import { expect, test, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/holdtoconfirm', { waitUntil: 'networkidle' });
	const row = page.locator('.htc-demo li', { hasText: 'Holiday photos' });
	const button = row.getByRole('button');
	await button.scrollIntoViewIfNeeded();
	return { row, button };
}

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
	test(`needs the full hold, with motion set to ${reducedMotion}`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion });
		const { row, button } = await open(page);
		await button.hover();
		await page.mouse.down();
		await page.waitForTimeout(700);
		await expect(row).toBeVisible();
		await expect(button).toHaveClass(/holding/);
		await page.mouse.up();
		await page.waitForTimeout(1500);
		await expect(row).toBeVisible();

		await button.hover();
		await page.mouse.down();
		await expect(row).toHaveCount(0, { timeout: 4000 });
		await page.mouse.up();
	});
}

test('the fill covers the whole button, and the button never changes size', async ({ page }) => {
	const { button } = await open(page);
	const size = () => button.evaluate((el: HTMLElement) => [el.offsetWidth, el.offsetHeight]);
	const before = await size();
	expect(await button.locator('.fill').evaluate((el: HTMLElement) => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight])).toEqual([0, 0, ...before]);
	await button.click();
	await expect(button).toHaveAccessibleName('Press again to confirm');
	expect(await size()).toEqual(before);
});

test('pressing twice works, but a double-click does not', async ({ page }) => {
	const { row, button } = await open(page);
	await button.dblclick();
	await page.waitForTimeout(600);
	await expect(row).toBeVisible();
	await button.click();
	await expect(row).toHaveCount(0);
});

test('two taps work on a touch screen', async ({ page, hasTouch }) => {
	test.skip(!hasTouch, 'this size has no touch screen');
	const { row, button } = await open(page);
	await button.tap();
	await expect(row.getByRole('status')).toHaveText('Press again to confirm');
	await page.waitForTimeout(600);
	await button.tap();
	await expect(row).toHaveCount(0);
});

test('sliding off cancels it', async ({ page }) => {
	const { row, button } = await open(page);
	await button.hover();
	await page.mouse.down();
	await page.waitForTimeout(500);
	const box = (await button.boundingBox())!;
	await page.mouse.move(box.x - 30, box.y - 30);
	await page.waitForTimeout(1700);
	await expect(row).toBeVisible();
	await page.mouse.up();
});

for (const other of ['right', 'middle'] as const) {
	test(`the ${other} button joining in cancels it`, async ({ page }) => {
		const { row, button } = await open(page);
		await button.hover();
		await page.mouse.down();
		await page.waitForTimeout(100);
		await page.mouse.down({ button: other });
		await page.waitForTimeout(100);
		await page.mouse.up();
		await page.waitForTimeout(1800);
		await expect(row).toBeVisible();
		await page.mouse.up({ button: other });
	});
}

test('scrolling the button cancels it, but scrolling something else does not', async ({ page }) => {
	const { row, button } = await open(page);
	await button.focus();
	await page.keyboard.down('Enter');
	await page.waitForTimeout(300);
	await page.evaluate(() => window.scrollBy({ top: 400, behavior: 'instant' }));
	await page.waitForTimeout(1700);
	await expect(row).toBeVisible();
	await page.keyboard.up('Enter');

	await page.evaluate(() => {
		document.body.insertAdjacentHTML('beforeend', '<div id="other" style="position: fixed; top: 0; width: 50px; height: 50px; overflow: auto"><div style="height: 500px"></div></div>');
	});
	await button.focus();
	await page.waitForTimeout(300);
	await page.keyboard.down('Enter');
	await page.waitForTimeout(300);
	await page.evaluate(() => (document.querySelector('#other')!.scrollTop = 100));
	await expect(row).toHaveCount(0, { timeout: 4000 });
	await page.keyboard.up('Enter');
});

test('switching window cancels it', async ({ page }) => {
	const { row, button } = await open(page);
	await button.hover();
	await page.mouse.down();
	await page.waitForTimeout(300);
	await page.evaluate(() => window.dispatchEvent(new Event('blur')));
	await page.waitForTimeout(1700);
	await expect(row).toBeVisible();
	await page.mouse.up();
});

for (const key of ['Enter', 'Space']) {
	test(`holding ${key} works, and letting go early does not`, async ({ page }) => {
		const { row, button } = await open(page);
		await button.focus();
		await page.keyboard.down(key);
		await page.waitForTimeout(600);
		await page.keyboard.up(key);
		await page.waitForTimeout(1300);
		await expect(row).toBeVisible();
		await expect(button).toHaveAccessibleName('Hold to delete');
		await page.keyboard.down(key);
		await expect(row).toHaveCount(0, { timeout: 4000 });
		await page.keyboard.up(key);
	});
}
