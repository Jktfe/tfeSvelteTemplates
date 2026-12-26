import { expect, test } from '@playwright/test';

// Safari swaps the words inside an <output> when its form resets, and Svelte then loses track of them.
// So these messages are in a <span role="status">, and still turn up the second time.
for (const [path, message] of [
	['/slider', /^Sent: custard=\d+$/],
	['/rangeslider', /^Looking between \d+ and \d+$/],
	['/segmentedcontrol', /^Sent: scone=\w+$/]
] as const) {
	test(`${path} says what was sent, even after Start again`, async ({ page }) => {
		await page.goto(path, { waitUntil: 'networkidle' });
		const form = page.locator('form').filter({ has: page.getByRole('button', { name: 'Start again' }) });
		const status = form.locator('.buttons').getByRole('status');
		for (let time = 0; time < 2; time++) {
			await form.evaluate((one: HTMLFormElement) => one.requestSubmit());
			await expect(status).toHaveText(message);
			await form.getByRole('button', { name: 'Start again' }).click();
			await expect(status).toHaveText('');
		}
	});
}
