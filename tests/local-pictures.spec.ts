import { expect, test } from '@playwright/test';

// Demo pages should draw their own pictures, so they work offline and show no stranger's face.
const pages = [
	'/avatar',
	'/avatarstack',
	'/beforeafter',
	'/bentogrid',
	'/domegallery',
	'/editor',
	'/expandingcard',
	'/linkimagehover',
	'/negativedevelop'
];

for (const path of pages) {
	test(`${path} loads every picture from this site`, async ({ page }) => {
		const outside: string[] = [];
		await page.route('**/*', (route) => {
			const request = route.request();
			const url = new URL(request.url());
			if (request.resourceType() === 'image' && url.protocol !== 'data:' && url.hostname !== 'localhost') {
				outside.push(url.href);
				return route.abort();
			}
			return route.continue();
		});
		await page.goto(path, { waitUntil: 'networkidle' });

		// Some pictures are lazy, hidden or on the move, so ask them all to load now.
		// (A frame with no address yet, such as a closed dialog's, is not a picture.)
		await page.locator('main img[src]').evaluateAll((images) => {
			for (const image of images as HTMLImageElement[]) image.loading = 'eager';
		});

		await expect
			.poll(() =>
				page
					.locator('main img[src]')
					.evaluateAll((images) =>
						(images as HTMLImageElement[])
							.filter((img) => !img.complete || !img.naturalWidth)
							.map((img) => img.src)
					)
			)
			.toEqual([]);
		expect(outside).toEqual([]);
	});
}

// The editor checks its picture box is a full web address before it will save.
test('/editor accepts the address of a starter picture', async ({ page }) => {
	await page.goto('/editor', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: /edit/i }).first().click();
	const address = page.locator('input[type="url"]');
	await expect(address).toHaveValue(/\/img\/[a-z]+\//);
	expect(await address.evaluate((input: HTMLInputElement) => input.validity.valid)).toBe(true);
});
