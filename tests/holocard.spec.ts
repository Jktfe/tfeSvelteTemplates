import { expect, test } from '@playwright/test';

test('subtle foil adds colour without washing out the product', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
	await page.goto('/holocard', { waitUntil: 'networkidle' });

	// A neutral swatch makes this independent of emoji fonts. WebKit can report
	// the right CSS opacity while drawing the colour at full strength.
	const swatch = page.locator('.hc-product__img').first();
	await swatch.evaluate((el) => {
		el.textContent = '';
		el.style.background = 'rgb(96, 96, 96)';
	});
	const png = await swatch.screenshot({ scale: 'css' });
	const brightest = await page.evaluate(async (src) => {
		const image = new Image();
		image.src = src;
		await image.decode();
		const ctx = document.createElement('canvas').getContext('2d')!;
		ctx.drawImage(image, 0, 0);
		const [r, g, b] = ctx.getImageData(40, 40, 1, 1).data;
		return Math.max(r, g, b);
	}, 'data:image/png;base64,' + png.toString('base64'));

	// Even a white overlay at 18% can only raise 96 to 125, plus rounding.
	expect(brightest).toBeGreaterThan(96);
	expect(brightest).toBeLessThanOrEqual(127);
});

test('the foil has the same corners as the card', async ({ page }) => {
	await page.goto('/holocard', { waitUntil: 'networkidle' });
	const corners = await page.locator('.holo').evaluateAll((holos) =>
		holos.map((holo) => {
			const card = holo.querySelector('.holo-content')!.firstElementChild!;
			return [getComputedStyle(holo).borderTopLeftRadius, getComputedStyle(card).borderTopLeftRadius];
		})
	);
	expect(corners.length).toBeGreaterThan(3);
	for (const [foil, card] of corners) {
		expect(card).not.toBe('0px');
		expect(foil).toBe(card);
	}
});

test('the cards show photographs, not emoji or a cartoon', async ({ page }) => {
	await page.goto('/holocard', { waitUntil: 'networkidle' });
	const demo = page.locator('.hc-stack');
	expect(await demo.innerText()).not.toMatch(/[\p{Extended_Pictographic}✦★]/u);
	await expect(demo.locator('svg')).toHaveCount(0);
	const pictures = demo.locator('.hc-photo, .hc-product__img');
	await expect(pictures).toHaveCount(5);
	const loaded = await pictures.evaluateAll((all) =>
		Promise.all(
			all.map(async (el) => {
				const image = new Image();
				image.src = getComputedStyle(el).backgroundImage.match(/url\("(.+?)"\)/)![1];
				await image.decode();
				return image.naturalWidth;
			})
		)
	);
	expect(Math.min(...loaded)).toBeGreaterThan(0);
});
