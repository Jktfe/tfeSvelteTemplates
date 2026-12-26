import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark']) {
	test('the grid fits and all three shapes spread at different speeds in ' + theme, async ({ page }) => {
		// Record the preview even if the page takes longer to settle than the wave lasts.
		await page.addInitScript(t => {
			localStorage.setItem('tfe-theme', t);
			document.addEventListener('animationstart', event => {
				if (event.target instanceof Element && event.target.matches('.ripple-grid .layer')) {
					document.body.dataset.preview = 'played';
				}
			});
		}, theme);
		await page.emulateMedia({ reducedMotion: 'no-preference' });
		await page.goto('/ripplegrid', { waitUntil: 'networkidle' });
		await expect(page.locator('.rg-demo')).toContainText('Tap a tile to start a ripple. Try two corners');
		const grid = page.getByRole('grid');
		expect(await grid.evaluate(g => g.scrollWidth <= g.clientWidth)).toBe(true);
		await grid.scrollIntoViewIfNeeded();
		await expect(page.locator('body')).toHaveAttribute('data-preview', 'played');
		await expect(grid.locator('.layer')).toHaveCount(0);
		const first = grid.getByRole('gridcell').first();
		const diagonal = grid.getByRole('gridcell', { name: 'Cell row 2 column 2', exact: true });
		for (const [name, distance] of [['Circle', Math.SQRT2], ['Diamond', 2], ['Square', 1]] as const) {
			await page.getByRole('radio', { name }).check();
			await expect(page.locator('.rg-demo [role=status]')).toContainText('arrow keys');
			await first.click();
			await expect(page.locator('.rg-demo [role=status]')).toHaveText(name + ' · Row 1, column 1');
			const delay = await diagonal.locator('.layer').evaluate(el => parseFloat(getComputedStyle(el).animationDelay));
			expect(delay).toBeCloseTo(distance / 12, 3);
		}
		await diagonal.click();
		await expect(first.locator('.layer')).toHaveCount(2);
	});
}

test('reduced motion lights only the tile reached by keyboard', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/ripplegrid', { waitUntil: 'networkidle' });
	const cells = page.getByRole('gridcell');
	await cells.first().scrollIntoViewIfNeeded();
	await expect(page.locator('.ripple-grid .layer')).toHaveCount(0);
	await cells.first().press('ArrowRight');
	await expect(cells.nth(1)).toBeFocused();
	await page.keyboard.press('Space');
	await expect(page.locator('.ripple-grid .layer')).toHaveCount(1);
	await expect(cells.nth(1).locator('.layer')).toHaveCSS('transform', 'none');
	await expect(page.locator('.rg-demo [role=status]')).toContainText('Row 1, column 2');
});

test('a short landscape window can see the opening wave', async ({ page }) => {
	await page.setViewportSize({ width: 844, height: 240 });
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.addInitScript(() => {
		document.addEventListener('animationstart', event => {
			if (!(event.target instanceof Element) || !event.target.matches('.ripple-grid .layer')) return;
			const box = document.querySelector('.pond')!.getBoundingClientRect();
			const visible = Math.min(box.bottom, innerHeight) - Math.max(box.top, 0);
			document.body.dataset.firstWave ??= String(visible / Math.min(innerHeight, box.height));
		});
	});
	await page.goto('/ripplegrid', { waitUntil: 'networkidle' });
	await page.locator('.pond').evaluate(el => el.scrollIntoView({ block: 'center' }));
	await expect.poll(async () => Number(await page.locator('body').getAttribute('data-first-wave'))).toBeGreaterThan(.55);
});
