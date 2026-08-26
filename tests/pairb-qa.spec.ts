import { test, expect } from '@playwright/test';

const PAIR_B_ROUTES = [
	{ slug: 'specularsurface', name: 'SpecularSurface' },
	{ slug: 'xraytext', name: 'XrayText' },
	{ slug: 'commandk', name: 'CommandK' },
	{ slug: 'splitview', name: 'SplitView' }
];

for (const route of PAIR_B_ROUTES) {
	test(`${route.name} route renders without console errors`, async ({ page }) => {
		const consoleErrors: string[] = [];
		const pageErrors: string[] = [];

		page.on('console', (msg) => {
			if (msg.type() === 'error') consoleErrors.push(msg.text());
		});
		page.on('pageerror', (err) => pageErrors.push(err.message));

		await page.goto(`/${route.slug}`, { waitUntil: 'networkidle' });
		await page.waitForTimeout(500);

		await page.screenshot({
			path: `static/ComponentScreenshots/${route.name}Shot.png`,
			fullPage: false
		});

		console.log(`\n=== ${route.name} (/${route.slug}) ===`);
		console.log(`Console errors: ${consoleErrors.length}`);
		consoleErrors.forEach((e) => console.log(`  - ${e}`));
		console.log(`Page errors: ${pageErrors.length}`);
		pageErrors.forEach((e) => console.log(`  - ${e}`));

		expect(consoleErrors.length).toBe(0);
		expect(pageErrors.length).toBe(0);
	});
}
