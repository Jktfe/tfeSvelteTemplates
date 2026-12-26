import { test, expect } from '@playwright/test';

test('linechart holds a reading until the next tap or an outside press', async ({ page }) => {
	await page.goto('/linechart', { waitUntil: 'networkidle' });
	const chart = page.locator('.chart-story .lc');
	const plot = chart.locator('.lc-plot');
	const tip = plot.locator('.lc-tooltip');
	const point = plot.locator('.lc-dot').nth(3);
	const press = async () => {
		if (test.info().project.use.hasTouch) await point.tap();
		else await point.click();
	};
	await press();
	await expect(tip).toContainText('Biscuits left 9');
	await expect(tip).toContainText('Cups of tea 8');
	await expect(chart.getByRole('status')).toContainText('Biscuits left 9');
	await press();
	await expect(tip).toHaveCount(0);
	await press();
	await page.locator('.chart-story h3').click();
	await expect(tip).toHaveCount(0);
	await plot.press('End');
	await expect(tip).toContainText('Cups of tea 12');
	expect(await tip.evaluate(el => el.getBoundingClientRect().right <= innerWidth)).toBe(true);
	await plot.press('Home');
	await expect(tip).toContainText('Biscuits left 24');
	expect(await tip.evaluate(el => el.getBoundingClientRect().left >= 0)).toBe(true);
	await plot.press('Escape');
	await expect(tip).toHaveCount(0);
});

test('linechart distinguishes series without colour and keeps hour labels apart', async ({page}) => {
	await page.goto('/linechart', {waitUntil:'networkidle'});
	const chart = page.locator('.chart-story .lc');
	await expect(chart.locator('.lc-line').last()).toHaveAttribute('stroke-dasharray', '8 4');
	await expect(chart.locator('.lc-end:visible, .lc-legend-item:visible')).toHaveText(['Biscuits left', 'Cups of tea']);
	const slots = chart.locator('.lc-slot');
	await expect(slots).toHaveCount(7);
	expect(await slots.evaluateAll(labels => labels.every((label, i) => !i ||
		labels[i-1].getBoundingClientRect().right <= label.getBoundingClientRect().left + 0.1))).toBe(true);
});

test('linechart reserves the same height before and after hydration', async ({browser, page}) => {
	const server = await browser.newPage({javaScriptEnabled: false});
	try {
		await page.goto('/linechart', {waitUntil: 'networkidle'});
		await server.goto(page.url());
		for (const width of [320, 375, 900]) {
			for (const tab of [server, page]) await tab.setViewportSize({width, height: 900});
			const chart = '.chart-story .lc';
			const initial = (await server.locator(chart).boundingBox())!;
			await expect(server.locator('.lc-legend')).toBeVisible({visible: initial.width < 580});
			await expect.poll(async () => (await page.locator(chart).boundingBox())!.height).toBe(initial.height);
		}
	} finally {
		await server.close();
	}
});
