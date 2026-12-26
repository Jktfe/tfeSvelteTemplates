import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.goto('/floatingdock/sandbox', { waitUntil: 'networkidle' });
});

test('each link leads to its own desk and marks it', async ({ page }) => {
	const links = page.locator('.dock-item');
	await expect(links).toHaveCount(6);
	const visited = new Set();
	for (const link of await links.all()) {
		const name = await link.getAttribute('aria-label');
		await link.click();
		await expect(link).toHaveAttribute('aria-current', 'page');
		await expect(page.locator('h1')).toContainText(name!);
		await expect(page.locator('[aria-current=page]')).toHaveCount(1);
		visited.add(page.url());
	}
	expect(visited.size).toBe(6);
	await page.goBack();
	await expect(links.nth(4)).toHaveAttribute('aria-current', 'page');
});

test('keyboard grows the icon without moving the link and respects reduced motion', async ({
	page,
	browserName
}) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	const link = page.locator('.dock-item').nth(1);
	const icon = link.locator('.dock-icon');
	const width = async () => (await icon.boundingBox())!.width;
	const before = await width();
	const box = await link.boundingBox();
	await page.locator('.dock-item').first().focus();
	await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
	await expect(link).toBeFocused();
	await expect.poll(width).toBeGreaterThan(before * 1.5);
	expect(await link.boundingBox()).toEqual(box);
	await expect.poll(width).toBeCloseTo(before * 2, 0);
	expect((await icon.boundingBox())!.y).toBeGreaterThan(
		(await page.locator('nav').boundingBox())!.y
	);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect.poll(width).toBe(before);
});

test('five names fit a small phone, six can scroll and the last line clears the dock', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 600 });
	const dock = page.locator('nav');
	const links = dock.locator('a');
	await expect(links).toHaveCount(6);
	for (const link of await links.all()) {
		await expect(
			link.getByText((await link.getAttribute('aria-label'))!, { exact: true })
		).toBeVisible();
		const box = (await link.boundingBox())!;
		expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
	}
	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
	await expect
		.poll(
			async () =>
				(await page.locator('article').boundingBox())!.y +
				(await page.locator('article').boundingBox())!.height
		)
		.toBeLessThan((await dock.boundingBox())!.y);
	expect(await dock.evaluate((n) => n.scrollWidth > n.clientWidth)).toBe(true);
	await links.last().evaluate((n) => n.remove());
	expect(await dock.evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(true);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('a mouse grows the centre icon most, then its neighbours', async ({ page }) => {
	test.skip(
		!(await page.evaluate(() => matchMedia('(hover:hover) and (pointer:fine)').matches)),
		'Needs a precise pointer'
	);
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	const links = page.locator('.dock-item');
	await links.nth(2).hover();
	await expect
		.poll(() =>
			links.evaluateAll((els) =>
				els.map((el) => getComputedStyle(el.querySelector('.dock-icon')!).transform)
			)
		)
		.toEqual(
			[1, 1.5, 2, 1.5, 1, 1].map((n) => (n === 1 ? 'none' : `matrix(${n}, 0, 0, ${n}, 0, 0)`))
		);
});

test('only the current name is underlined and touch leaves no space for hover', async ({
	page
}) => {
	const link = page.locator('.dock-item[aria-current]');
	await expect(link).toHaveCSS('text-decoration-line', 'none');
	await expect(link.locator('span').last()).toHaveCSS('text-decoration-line', 'underline');
	await expect(link.locator('.dock-icon')).toHaveCSS('text-decoration-line', 'none');
	if (await page.evaluate(() => matchMedia('(pointer:coarse)').matches)) {
		const gap =
			(await link.locator('.dock-icon').boundingBox())!.y -
			(await page.locator('nav').boundingBox())!.y;
		expect(gap).toBeLessThanOrEqual(14);
	}
});
