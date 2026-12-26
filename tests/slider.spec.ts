import { expect, test, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/slider', { waitUntil: 'networkidle' });
	const slider = page.locator('.pudding .slider');
	await slider.scrollIntoViewIfNeeded();
	return { slider, input: slider.getByRole('slider', { name: 'How much custard?' }) };
}

test('a press on the line goes there, and the words and the pudding follow', async ({ page }) => {
	const { slider, input } = await open(page);
	const { width, height } = (await input.boundingBox())!;
	await input.click({ position: { x: width * 0.78, y: height / 2 } });
	await expect(page.locator('.verdict')).toHaveText('The pudding is now an island.');
	const number = Number(await input.inputValue());
	expect(number).toBeGreaterThan(70);
	await expect(slider).toContainText(`${number}%`);
	await expect(input).toHaveAttribute('aria-valuetext', `${number}%`);
});

test('the words don’t wobble as the number gets longer', async ({ page }) => {
	const { slider, input } = await open(page);
	const place = () => slider.locator('label').evaluate((el) => JSON.stringify(el.getBoundingClientRect()));
	await input.fill('9');
	const before = await place();
	const height = (await slider.boundingBox())!.height;
	for (const number of ['10', '100']) {
		await input.fill(number);
		expect(await place()).toBe(before);
		expect((await slider.boundingBox())!.height).toBe(height);
	}
});

test('it’s sent in a form, and a reset button takes the words and the colour back too', async ({ page }) => {
	const { slider, input } = await open(page);
	await input.focus();
	await page.keyboard.press('End');
	await page.getByRole('button', { name: 'Order it' }).click();
	await expect(page.locator('.pudding [role=status]')).toHaveText('Sent: custard=100');
	await page.getByRole('button', { name: 'Start again' }).click();
	await expect(input).toHaveValue('30');
	await expect(slider).toContainText('30%');
	await expect(slider.locator('.filled')).toHaveAttribute('style', /width: 30%/);
});

test('the colour stays on the handle’s side on a right-to-left page', async ({ page }) => {
	const { slider, input } = await open(page);
	await page.evaluate(() => (document.documentElement.dir = 'rtl'));
	const line = (await input.boundingBox())!;
	await input.click({ position: { x: line.width * 0.8, y: line.height / 2 } });
	const number = Number(await input.inputValue());
	expect(number).toBeLessThan(30);
	const filled = (await slider.locator('.filled').boundingBox())!;
	expect(Math.round(filled.x + filled.width)).toBe(Math.round(line.x + line.width));
	expect(filled.width / line.width).toBeCloseTo(number / 100, 1);
});

test('it’s tall enough for a thumb, and nothing sticks out at 320px', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	const { input } = await open(page);
	expect((await input.boundingBox())!.height).toBeGreaterThanOrEqual(44);
	await input.fill('100');
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('high contrast still shows how far along it is', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can pretend.');
	await page.emulateMedia({ forcedColors: 'active' });
	const { slider } = await open(page);
	const colours = await slider.locator('.filled').evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(document.body).backgroundColor]);
	expect(colours[0]).not.toBe(colours[1]);
	await expect(slider.locator('.line')).toHaveCSS('height', '44px');
});
