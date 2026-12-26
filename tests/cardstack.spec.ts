import { expect, test } from '@playwright/test';

test('all six demo photos load without an external image service', async ({ page }) => {
	const externalImages: string[] = [];
	await page.route('https://images.unsplash.com/**', (route) => {
		externalImages.push(route.request().url());
		return route.abort();
	});
	await page.goto('/cardstack');
	const stack = page.locator('.prints');
	const photos = stack.locator('img.card-image');
	await expect(photos).toHaveCount(6);
	await expect.poll(() => photos.evaluateAll((images) => images.map((image) => {
		const img = image as HTMLImageElement;
		const url = new URL(img.currentSrc || img.src);
		return url.origin === location.origin && url.pathname.startsWith('/img/cardstack/') &&
			url.pathname.endsWith('.webp') && img.complete && img.naturalWidth === 800 && img.naturalHeight === 600;
	}))).toEqual(Array(6).fill(true));
	expect(externalImages).toEqual([]);
});

test('three quick presses throw three prints, and all of them land', async ({ page }) => {
	await page.goto('/cardstack', { waitUntil: 'networkidle' });
	const stack = page.locator('.prints .stack-container');
	const next = stack.getByRole('button', { name: 'Next' });
	// Pressed inside the page, as separate clicks can be slower than a throw on a busy machine.
	const inTheAir = await next.evaluate(async (button: HTMLButtonElement) => {
		for (let i = 0; i < 3; i++) {
			button.click();
			await new Promise((done) => setTimeout(done, 20));
		}
		return document.querySelectorAll('.prints .thrown').length;
	});
	expect(inTheAir).toBe(3);
	await expect(stack.locator('.thrown')).toHaveCount(0);
});

test('nothing is thrown at somebody who asks for less movement', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/cardstack', { waitUntil: 'networkidle' });
	const stack = page.locator('.prints .stack-container');
	const next = stack.getByRole('button', { name: 'Next' });
	await next.click();
	await next.click();
	expect(await stack.evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => 'animationName' in a).length)).toBe(0);
});
