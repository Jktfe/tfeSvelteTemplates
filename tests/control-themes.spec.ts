import { expect, test } from '@playwright/test';

// Check a colour the visitor sees.
const controls = [
	['pagination', '.page-num:not(.active)'],
	['slider', '.slider .filled'],
	['rangeslider', '.range-slider .filled'],
	['segmentedcontrol', '.segmented'],
	['datepicker', '.date-picker .field'],
	['daterangepicker', '.date-range'],
	['combobox', '.combobox .field'],
	['taginput', '.tag-input .field'],
	['pininput', '.pin-input span', 'border-top-color'] // Its squares are only an edge.
] as const;

for (const [route, selector, part = 'background-color'] of controls) {
	test(`${route} follows the nearest theme and falls back to the system`, async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
		await page.goto('/' + route, { waitUntil: 'networkidle' });
		const demo = page.locator('.cp-demo__shell');
		const control = demo.locator(selector).first();
		const colour = () => control.evaluate((el, part) => getComputedStyle(el).getPropertyValue(part), part);
		const toggle = page.getByRole('button', { name: /Switch to (light|dark) theme/ });
		const light = await colour();

		await toggle.click();
		await expect.poll(colour).not.toBe(light);
		const dark = await colour();

		await demo.evaluate((el) => el.setAttribute('data-theme', 'light'));
		await expect.poll(colour).toBe(light);
		await toggle.click();
		await demo.evaluate((el) => el.setAttribute('data-theme', 'dark'));
		await expect.poll(colour).toBe(dark);

		await demo.evaluate((el) => el.removeAttribute('data-theme'));
		await expect.poll(colour).toBe(light);
		await page.locator('html').evaluate((el) => el.removeAttribute('data-theme'));
		await page.emulateMedia({ colorScheme: 'dark' });
		await expect.poll(colour).toBe(dark);
	});
}

test('both calendars give all seven days room on a narrow phone', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 740 });
	for (const route of ['datepicker', 'daterangepicker']) {
		await page.goto('/' + route, { waitUntil: 'networkidle' });
		const demo = page.locator('.cp-demo__shell');
		if (route === 'datepicker') await demo.locator('.field').first().click();
		const week = demo.locator('tbody tr').nth(1);
		await expect(week.getByRole('button')).toHaveCount(7);
		const day = await week.getByRole('button').last().boundingBox();
		expect(day!.width).toBeGreaterThanOrEqual(24);
		expect(await demo.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
			await demo.evaluate((el) => el.clientWidth)
		);
	}
});
