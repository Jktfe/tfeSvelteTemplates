import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

/*
 * A hire date is a day, and not a moment. If a table turns it into a moment, people ahead of
 * London's winter time save the day before, and people behind it see the day before.
 */
test.use({ viewport: { width: 1800, height: 1000 } }); // Wide enough to draw the dates.

// Our fonts come from the internet. When they're slow, WebKit can keep every press waiting for ten seconds.
test.beforeEach(({ page }) => page.route(/fonts\.(googleapis|gstatic)\.com|vercel-scripts/, (route) => route.abort()));

/** Opens the page as if someone had signed in, and keeps what it tries to save. */
async function openSignedIn(page: Page) {
	const saved: Record<string, unknown>[] = [];
	await page.route('**/datagrid', async (route) => {
		const response = await route.fetch();
		const html = await response.text();
		const signedIn = html.replace('usingDatabase:false', 'usingDatabase:true').replace('isSignedIn:false', 'isSignedIn:true');
		expect(signedIn).not.toBe(html);
		await route.fulfill({ response, body: signedIn });
	});
	await page.route('**/datagrid/api', async (route) => {
		saved.push(route.request().postDataJSON());
		await route.fulfill({ json: { success: true } });
	});
	await page.goto('/datagrid', { waitUntil: 'networkidle' });
	return saved;
}

for (const timezoneId of ['Europe/London', 'America/New_York', 'Pacific/Auckland']) {
	test.describe(timezoneId, () => {
		test.use({ timezoneId });

		test('the day you choose is the day you see, save and export', async ({ page }) => {
			const saved = await openSignedIn(page);
			const grid = page.getByRole('region', { name: 'Staff' });
			const day = grid.locator('[data-row-id="2"][data-col-id$="hireDate"]');
			await expect(day).toHaveText('1 Jun 2021');

			await day.click();
			await day.click();
			const picker = grid.locator('input[type="date"]');
			await expect(picker).toHaveValue('2021-06-01');
			await picker.fill('2021-06-20');
			await picker.press('Enter');
			await expect(day).toHaveText('20 Jun 2021');
			await expect.poll(() => saved).toEqual([{ id: 2, hireDate: '2021-06-20' }]);

			const download = page.waitForEvent('download');
			await grid.getByRole('button', { name: 'Download' }).click();
			const file = readFileSync(await (await download).path(), 'utf8');
			expect(file.split('\n')[2]).toContain('2021-06-20');

			await grid.getByRole('searchbox').fill('20 jun 2021');
			await expect(day).toBeVisible();
			await expect(grid.getByRole('status')).toHaveText('1 found');
		});

		test('the simple table shows the right day too', async ({ page }) => {
			await page.goto('/datagrid', { waitUntil: 'networkidle' });
			await expect(page.getByRole('table', { name: 'Lost property' })).toContainText('20 Jun 2026');
		});
	});
}
