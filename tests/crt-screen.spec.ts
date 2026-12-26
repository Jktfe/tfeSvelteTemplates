import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('the roll actually travels and can be paused and resumed', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/crtscreen', { waitUntil: 'networkidle' });
	const band = page.locator('.crt-roll').last();
	await expect
		.poll(() => band.evaluate((el) => el.getAnimations().length), { timeout: 1500 })
		.toBe(1);
	const y = () => band.evaluate((el) => el.getBoundingClientRect().top);
	const start = await y();
	await expect.poll(y).toBeGreaterThan(start + 2);
	await page.getByRole('button', { name: 'Pause the picture' }).click();
	await expect(band).toHaveCSS('animation-play-state', 'paused');
	await page.waitForTimeout(100);
	const stopped = await y();
	await page.waitForTimeout(200);
	expect(await y()).toBe(stopped);
	await page.getByRole('button', { name: 'Resume the picture' }).click();
	await expect.poll(y).toBeGreaterThan(stopped + 2);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect(band).toBeHidden();
	await expect(page.getByRole('button', { name: 'Pause the picture' })).toBeHidden();
});

for (const theme of ['light', 'dark']) {
	test('no clipped words at 320px and 200% text in ' + theme, async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 760 });
		await page.goto('/crtscreen', { waitUntil: 'networkidle' });
		await page.evaluate((t) => {
			document.documentElement.dataset.theme = t;
			document.documentElement.style.fontSize = '200%';
		}, theme);
		const screens = page.locator('.crt-screen');
		await screens.first().waitFor();
		const check = async () => {
			expect(
				await screens.evaluateAll((els) =>
					Math.max(...els.map((e) => e.scrollWidth - e.clientWidth))
				)
			).toBeLessThanOrEqual(1);
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
		};
		await check();
		for (const name of ['Travel', 'Weather', 'News']) {
			await page.getByRole('button', { name, exact: true }).click();
			await check();
		}
	});
}

test('links, text selection and screen colours work through the glass', async ({ page }) => {
	await page.goto('/crtscreen', { waitUntil: 'networkidle' });
	const screen = page.locator('.crt-screen');
	await expect(screen).toHaveCSS('color-scheme', 'dark');
	const colours = new Set();
	for (const profile of ['amber', 'green', 'broadcast']) {
		await page.getByLabel('Screen colour').selectOption(profile);
		await expect(screen).toHaveAttribute('data-profile', profile);
		colours.add(await screen.evaluate((el) => getComputedStyle(el).color));
	}
	expect(colours.size).toBe(3);
	const text = screen.locator('article p');
	await text.scrollIntoViewIfNeeded();
	await text.click({ clickCount: 3 });
	await expect
		.poll(() => page.evaluate(() => getSelection()?.toString()))
		.toContain('Staff at the Lost Property Office');
	await screen.getByRole('link', { name: /Lost Property Office/ }).click();
	await expect(page).toHaveURL(/\/floatingdock$/);
});

test('forced colours remove shadows, lines and motion', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Forced colour emulation in Chromium');
	await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'no-preference' });
	await page.goto('/crtscreen', { waitUntil: 'networkidle' });
	const screen = page.locator('.crt-screen');
	await expect(screen).toHaveCSS('background-image', 'none');
	await expect(screen).toHaveCSS('text-shadow', 'none');
	await expect(screen.locator('.crt-roll')).toBeHidden();
	await expect(screen.getByRole('button', { name: 'Pause the picture' })).toBeHidden();
});

test('the glass stays dark without color-mix()', async ({ page }) => {
	const source = readFileSync('src/lib/components/CRTScreen.svelte', 'utf8');
	const css = source.split('<style>')[1].split('</style>')[0];
	await page.setContent('<div class="crt-screen" data-profile="broadcast">Lostfax</div>');
	await page.addStyleTag({ content: css.replaceAll('color-mix(', 'unsupported(') });
	await expect(page.locator('.crt-screen')).toHaveCSS('background-color', 'rgb(9, 14, 20)');
});
