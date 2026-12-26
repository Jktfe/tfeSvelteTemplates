import { expect, test } from '@playwright/test';
import { standInForAnalytics } from './analytics';

test('the install prompt and command name every package and file', async ({ page }) => {
	await standInForAnalytics(page);
	await page.goto('/location', { waitUntil: 'networkidle' });
	for (const box of [page.locator('.agent-prompt__body'), page.locator('.cp-install')]) {
		await expect(box).toContainText('bun add leaflet @types/leaflet');
		await expect(box).toContainText('src/lib/components/MapBasic.svelte');
	}
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow).toBeLessThanOrEqual(0);
});
