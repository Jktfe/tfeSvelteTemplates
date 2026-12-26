import { expect, test, type Page } from '@playwright/test';

/** Where the middle of each pool is, compared to the size of the box. */
const pools = (page: Page) =>
	page.locator('.mesh').first().evaluate((mesh) => {
		const box = mesh.getBoundingClientRect();
		return [...mesh.querySelectorAll('.pools span')].map((pool) => {
			const { x, y, width, height } = pool.getBoundingClientRect();
			return { x: (x + width / 2 - box.x) / box.width, y: (y + height / 2 - box.y) / box.height };
		});
	});

test('you can see it move: every pool travels a good way in three seconds', async ({ page }) => {
	await page.goto('/meshgradient');
	const furthest = [0, 0, 0, 0, 0, 0, 0];
	const start = await pools(page);
	expect(start).toHaveLength(7);
	for (let i = 0; i < 10; i++) {
		await page.waitForTimeout(300);
		(await pools(page)).forEach(({ x, y }, n) => (furthest[n] = Math.max(furthest[n], Math.hypot(x - start[n].x, y - start[n].y))));
	}
	for (const distance of furthest) expect(distance).toBeGreaterThan(0.15);
});

test('the colours reach all the way across the box', async ({ page }) => {
	await page.goto('/meshgradient');
	const [box, layer] = await page.locator('.mesh').first().evaluate((mesh) => [mesh, mesh.querySelector('.pools')!].map((el) => {
		const { x, y, width, height } = el.getBoundingClientRect();
		return { x, y, width, height };
	}));
	expect(layer).toEqual(box);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('holds still for people who prefer less motion, and at speed 0', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/meshgradient');
	const still = async () => {
		const before = await pools(page);
		await page.waitForTimeout(500);
		expect(await pools(page)).toEqual(before);
	};
	await still();
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await expect(async () => {
		await page.getByRole('slider').fill('0');
		await expect(page.getByText('Speed: 0×')).toBeVisible({ timeout: 500 });
	}).toPass();
	await still();
});

test('white words stay readable on every ready-made colour', async ({ page }) => {
	await page.goto('/meshgradient');
	for (const name of ['Northern lights', 'Last bus home', 'Deep end', 'Bramble jam']) {
		await expect(async () => {
			await page.getByRole('button', { name }).click();
			await expect(page.locator('.mesh strong')).toHaveText(name, { timeout: 500 });
		}).toPass();
		const contrasts = await page.locator('.mesh').first().evaluate((mesh) => {
			const colours = [getComputedStyle(mesh).backgroundColor, ...[...mesh.querySelectorAll<HTMLElement>('.pools span')].map((pool) => pool.style.getPropertyValue('--color'))];
			const canvas = document.createElement('canvas').getContext('2d')!;
			return colours.map((colour) => {
				canvas.fillStyle = colour;
				canvas.fillRect(0, 0, 1, 1);
				const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
				return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
			});
		});
		for (const contrast of contrasts) expect(contrast, name).toBeGreaterThanOrEqual(4.5);
	}
});
