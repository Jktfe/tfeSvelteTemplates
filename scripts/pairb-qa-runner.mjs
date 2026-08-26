// @ts-nocheck — QA tooling script, not product code
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const ROUTES = [
	{ slug: 'specularsurface', name: 'SpecularSurface' },
	{ slug: 'xraytext', name: 'XrayText' },
	{ slug: 'commandk', name: 'CommandK' },
	{ slug: 'splitview', name: 'SplitView' }
];

const browser = await chromium.launch({
	executablePath: '/Users/jamesking/Library/Caches/ms-playwright/chromium-1237/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
});
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await context.newPage();

const results = [];

for (const route of ROUTES) {
	const consoleErrors = [];
	const pageErrors = [];

	page.removeAllListeners('console');
	page.removeAllListeners('pageerror');
	page.on('console', (msg) => {
		if (msg.type() === 'error') consoleErrors.push(msg.text());
	});
	page.on('pageerror', (err) => pageErrors.push(err.message));

	try {
		const resp = await page.goto(`http://localhost:5173/${route.slug}`, { waitUntil: 'networkidle', timeout: 15000 });
		const status = resp?.status() ?? 'unknown';
		await page.waitForTimeout(800);
		await page.screenshot({
			path: `static/ComponentScreenshots/${route.name}Shot.png`,
			fullPage: false
		});

		// Also verify the H1/h4 rendered (route smoke)
		const headingText = await page.locator('h4, h1').first().textContent().catch(() => null);

		results.push({
			route: route.slug,
			name: route.name,
			status,
			consoleErrors: consoleErrors.length,
			pageErrors: pageErrors.length,
			consoleErrorTexts: consoleErrors,
			pageErrorTexts: pageErrors,
			headingText: headingText?.trim() ?? null,
			screenshot: `static/ComponentScreenshots/${route.name}Shot.png`
		});
	} catch (err) {
		results.push({
			route: route.slug,
			name: route.name,
			status: 'CRASH',
			consoleErrors: consoleErrors.length,
			pageErrors: pageErrors.length,
			error: err.message,
			consoleErrorTexts: consoleErrors,
			pageErrorTexts: pageErrors,
			screenshot: null
		});
	}
}

await browser.close();

console.log('\n=== Pair B QA Results ===\n');
for (const r of results) {
	console.log(`${r.name} (/${r.route})`);
	console.log(`  HTTP: ${r.status}`);
	console.log(`  Console errors: ${r.consoleErrors}`);
	if (r.consoleErrorTexts?.length) r.consoleErrorTexts.forEach((e) => console.log(`    - ${e}`));
	console.log(`  Page errors: ${r.pageErrors}`);
	if (r.pageErrorTexts?.length) r.pageErrorTexts.forEach((e) => console.log(`    - ${e}`));
	console.log(`  Heading: ${r.headingText ?? '(none)'}`);
	console.log(`  Screenshot: ${r.screenshot ?? '(none)'}`);
	console.log('');
}

writeFileSync('/tmp/pairb-qa-results.json', JSON.stringify(results, null, 2));
console.log('Results written to /tmp/pairb-qa-results.json');
