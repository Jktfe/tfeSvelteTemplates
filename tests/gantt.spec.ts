import { expect, test } from '@playwright/test';

for (const timezoneId of ['Europe/London', 'America/New_York']) {
	test.describe(timezoneId, () => {
		test.use({ timezoneId });
		test('the narrow plan explains what each job needs and offers a scrollable timeline', async ({ page }) => {
			await page.setViewportSize({ width: 320, height: 800 });
			await page.goto('/gantt', { waitUntil: 'networkidle' });
			const plan = page.getByRole('group', { name: /Christmas dinner/ });
			const job = plan.getByRole('button', { name: /Roast the potatoes Alex/ });
			await expect(job).toContainText('25 Dec');
			await expect(job).toContainText('Waits for Peel 38 potatoes, Turn the oven on');
			await job.click();
			await expect(page.locator('.g-state')).toContainText('peeling');
			await plan.getByRole('button', { name: 'Show timeline' }).click();
			const timeline = plan.getByRole('region');
			await expect(timeline).toBeVisible();
			expect(await timeline.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
			expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
		});
	});
}

test('a wide timeline keeps the plan in reading order and supports keyboard selection', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/gantt', { waitUntil: 'networkidle' });
	const plan = page.getByRole('group', { name: /Christmas dinner/ });
	await expect(plan.getByRole('region')).toBeVisible();
	await expect(plan.getByRole('listitem').nth(6)).toContainText('Waits for Roast the potatoes, Find a ninth chair');
	const oven = plan.getByRole('button', { name: /Turn the oven on, Dad/ });
	await oven.focus();
	await page.keyboard.press('Enter');
	await expect(page.locator('.g-state')).toContainText('dial');
	await plan.getByRole('button', { name: 'Show task list' }).click();
	await expect(plan.getByRole('region')).toHaveCount(0);
	await expect(plan.getByRole('button', { name: /Serve the pudding Gran/ })).toBeVisible();
});

test('the schedule keeps its height when scripts start', async ({ page }) => {
	let resume!: () => void;
	const gate = new Promise<void>(resolve => { resume = resolve; });
	await page.route('**/*', async route => {
		if (route.request().resourceType() === 'script') await gate;
		await route.continue();
	});
	const chart = page.locator('.gantt').first();
	const height = () => chart.evaluate(el => el.clientHeight);
	let before: number;
	try {
		await page.goto('/gantt', { waitUntil: 'commit' });
		await chart.waitFor({ state: 'attached' });
		await expect(chart).toHaveCSS('container-type', 'inline-size');
		before = await height();
	} finally {
		resume();
	}
	await expect(chart.locator('.tools button')).toBeEnabled();
	expect(await height()).toBe(before);
});

test.describe('without scripts', () => {
	test.use({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
	test('the desktop plan stays readable', async ({ page }) => {
		await page.goto('/gantt');
		const chart = page.locator('.gantt').first();
		await expect(chart.locator('.gantt-scroll')).toBeHidden();
		await expect(chart.locator('li .details').filter({ hasText: 'Waits for Peel 38 potatoes' })).toBeVisible();
	});
});
