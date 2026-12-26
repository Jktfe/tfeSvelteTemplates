import { test, expect } from '@playwright/test';

for (const theme of ['dark', 'light']) {
	test('city buttons turn the globe and keep labels inside in ' + theme, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.addInitScript(() => {
			const proto = CanvasRenderingContext2D.prototype;
			const fill = proto.fillText;
			proto.fillText = function (text, x, y) {
				if (this.canvas.closest('.globe-container')) {
					const left = x - 8;
					const right = x + this.measureText(text).width + 8;
					if (left < 0 || right > this.canvas.clientWidth || y < 12 || y + 12 > this.canvas.clientHeight)
						this.canvas.dataset.clipped = text;
					this.canvas.dataset[text.replace(/[^A-Za-z]/g, '')] = String(this.fillStyle);
				}
				fill.call(this, text, x, y);
			};
		});
		await page.goto('/globepresence', { waitUntil: 'networkidle' });
		const canvas = page.locator('.globe-container canvas');
		await canvas.scrollIntoViewIfNeeded();
		await expect(page.getByRole('button', { name: /Pause rotation/ })).toHaveCount(0);
		if (theme === 'light') await page.getByRole('button', { name: 'Day view' }).click();
		const ink = theme === 'light' ? '#061530' : '#ffffff';
		await expect(canvas).toHaveAttribute('data--london', ink);
		const before = await canvas.evaluate(c => (c as HTMLCanvasElement).toDataURL());
		await page.getByRole('button', { name: /Tokyo/ }).press('Enter');
		await expect(canvas).toHaveAttribute('data--tokyo', ink);
		expect(await canvas.evaluate((c, initial) => (c as HTMLCanvasElement).toDataURL() !== initial, before)).toBe(true);
		await page.getByRole('button', { name: /San Francisco/ }).click();
		await expect(canvas).toHaveAttribute('data--san-francisco', ink);
		expect(await canvas.getAttribute('data-clipped')).toBeNull();
		await expect(page.locator('.globe-sr-only li')).toHaveCount(6);
	});
}

test('the globe and every city fit on one screen, so you can see it turn', async ({ page }) => {
	await page.goto('/globepresence', { waitUntil: 'networkidle' });
	const canvas = page.locator('.globe-container canvas');
	// Put the globe just under the page's header.
	await canvas.evaluate(c => {
		const header = document.querySelector('header')!.getBoundingClientRect().height;
		window.scrollTo({ top: c.getBoundingClientRect().top + window.scrollY - header - 4, behavior: 'instant' });
	});
	await expect(canvas).toBeInViewport({ ratio: 1 });
	for (const city of await page.locator('.cities button').all()) {
		await expect(city).toBeInViewport({ ratio: 1 });
	}
});

test('pause stops rotation and dragging still turns the globe', async ({ page }) => {
	await page.goto('/globepresence', { waitUntil: 'networkidle' });
	const canvas = page.locator('.globe-container canvas');
	await page.getByRole('button', { name: 'Pause rotation' }).click();
	await canvas.scrollIntoViewIfNeeded();
	const still = () => canvas.evaluate(c => (c as HTMLCanvasElement).toDataURL());
	const initial = await still();
	await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
	expect(await still() === initial).toBe(true);
	const box = (await canvas.boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width * .8, box.y + box.height / 2, { steps: 4 });
	await page.mouse.up();
	expect(await still() !== initial).toBe(true);
	await page.getByRole('button', { name: 'Resume rotation' }).click();
	const resumed = await still();
	await expect.poll(async () => await still() !== resumed).toBe(true);
});
