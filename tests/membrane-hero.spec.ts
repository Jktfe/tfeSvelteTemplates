import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('no clipping at 320px with doubled text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 720 });
	await page.goto('/membrane-hero', { waitUntil: 'networkidle' });
	await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
	const hero = page.locator('.mh-root').first();
	expect(await hero.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});

test('an idle hero has no running effects', async ({ page }) => {
	await page.goto('/membrane-hero', { waitUntil: 'networkidle' });
	const hero = page.locator('.mh-root').first();
	expect(
		await hero.evaluate(
			(el) => el.getAnimations({ subtree: true }).length + el.querySelectorAll('animate').length
		)
	).toBe(0);
});

test('a heading and working link without scripts or motion', async ({ browser, baseURL }) => {
	const page = await browser.newPage({
		javaScriptEnabled: false,
		reducedMotion: 'reduce',
		baseURL
	});
	try {
		await page.goto('/membrane-hero', { waitUntil: 'domcontentloaded' });
		const hero = page.locator('.mh-root').first();
		await expect(hero.locator('animate')).toHaveCount(0, { timeout: 500 });
		await expect(hero.getByRole('heading')).toHaveText('Please do not feed the wallpaper.');
		await expect(hero.getByRole('link')).toHaveAttribute('href', '/calendarheatmap');
	} finally {
		await page.close();
	}
});

test('only a press reveals the paw, then the sheet settles', async ({ page, isMobile }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/membrane-hero', { waitUntil: 'networkidle' });
	const sheet = page.getByRole('button', { name: 'Press the wallpaper' });
	const paw = sheet.locator('svg');
	const bulge = sheet.locator('.mh-bulge');
	await sheet.scrollIntoViewIfNeeded();
	if (!isMobile) {
		const start = await bulge.boundingBox();
		await sheet.hover({ position: { x: 60, y: 90 } });
		expect((await bulge.boundingBox())?.x).not.toBe(start?.x);
		await expect(paw).toHaveCount(0);
		await sheet.dispatchEvent('pointercancel');
		expect((await bulge.boundingBox())?.x).toBe(start?.x);
		await sheet.press('Enter');
	} else await sheet.tap();
	await expect(paw).toBeVisible();
	await expect(paw).toHaveCount(0);
	await expect.poll(() => sheet.evaluate((n) => n.getAnimations({ subtree: true }).length)).toBe(0);
	await sheet.press('Space');
	await expect(paw).toBeVisible();
	await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
	await expect(paw).toHaveCount(0, { timeout: 900 });
});

test('reduced motion gives a still reply and leaves scrolling to the browser', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/membrane-hero', { waitUntil: 'networkidle' });
	const sheet = page.getByRole('button', { name: 'Press the wallpaper' });
	await expect(sheet).toHaveCSS('touch-action', 'auto');
	await sheet.press('Enter');
	await expect(sheet.locator('svg')).toBeVisible();
	expect(await sheet.evaluate((n) => n.getAnimations({ subtree: true }).length)).toBe(0);
	await sheet.press('Space');
	await expect(sheet.locator('svg')).toHaveCount(0, { timeout: 500 });
	await sheet.press('Enter');
	await sheet.dispatchEvent('pointercancel');
	await expect(sheet.locator('svg')).toHaveCount(0);
});

test('the hero shares a flex row and fits a centred column', async ({ page }) => {
	await page.goto('/membrane-hero', { waitUntil: 'networkidle' });
	const widths = await page.locator('.mh-root').evaluate((el) => {
		const box = document.createElement('div');
		box.style.cssText = 'display:flex;width:900px';
		const other = document.createElement('div');
		other.style.flex = '0 0 200px';
		const hero = el.cloneNode(true) as HTMLElement;
		box.append(other, hero);
		document.body.append(box);
		const row = hero.clientWidth;
		box.style.flexDirection = 'column';
		box.style.alignItems = 'center';
		return [row, hero.clientWidth];
	});
	expect(widths).toEqual([700, 900]);
});
test('held Enter gives one press', async ({ page }) => {
	await page.goto('/membrane-hero', { waitUntil: 'networkidle' });
	const sheet = page.locator('.mh-sheet');
	await sheet.focus();
	await sheet.evaluate((el) =>
		el.addEventListener('click', () =>
			el.setAttribute('data-clicks', (el.getAttribute('data-clicks') ?? '') + '!')
		)
	);
	for (let i = 0; i < 5; i++) await page.keyboard.down('Enter');
	await page.keyboard.up('Enter');
	expect(await sheet.getAttribute('data-clicks')).toBe('!');
});
test('wallpaper keeps its height without container units', async ({ page }) => {
	const source = readFileSync('src/lib/components/MembraneHero.svelte', 'utf8');
	const css = source.split('<style>')[1].split('</style>')[0];
	await page.setContent('<div class="mh-area"></div>');
	await page.addStyleTag({ content: css.replaceAll('cqi', 'unsupported') });
	expect(await page.locator('.mh-area').evaluate((n) => n.clientHeight)).toBeGreaterThan(0);
});
