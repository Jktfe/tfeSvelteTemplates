import { expect, test } from '@playwright/test';

test('its old storyboard page leads here', async ({ page }) => {
	await page.goto('/storyboard/shineborder');
	await expect(page).toHaveURL('/shineborder');
});
