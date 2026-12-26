import { expect, test, type Page } from '@playwright/test';

const curtain = '.cp-window .curtain';

/** How many pixels of the demo box the curtain covers. Measured in one go, in case the page moves. */
const covered = (page: Page) =>
	page.evaluate(() => {
		const box = document.querySelector('.cp-window')!;
		const top = box.getBoundingClientRect().top + box.clientTop;
		return box.querySelector('.curtain')!.getBoundingClientRect().bottom - top;
	});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('the curtain still lifts, and the page is clear', async ({ page }) => {
		await page.goto('/cinematicpreloader');
		expect(await covered(page)).toBeGreaterThan(100);
		await expect.poll(() => covered(page), { timeout: 8000 }).toBeLessThan(0.5);
		await expect(page.locator('.cp-window h3')).toBeVisible();
	});

	test('with animations switched off, the page is clear at once', async ({ page }) => {
		await page.goto('/cinematicpreloader');
		// addStyleTag never finishes when JavaScript is off.
		await page.evaluate(() => {
			const style = document.createElement('style');
			style.textContent = '* { animation: none !important }';
			document.head.append(style);
		});
		expect(await covered(page)).toBeLessThan(0.5);
	});
});

test('counts 3, 2, 1, then goes away', async ({ page }) => {
	await page.goto('/cinematicpreloader', { waitUntil: 'networkidle' });
	await page.evaluate(() => {
		const seen: string[] = ((window as unknown as { seen: string[] }).seen = []);
		(function look() {
			const showing = [...document.querySelectorAll('.cp-window .curtain span')].filter((el) => getComputedStyle(el).opacity === '1');
			const text = showing.map((el) => el.textContent).join('+');
			if (text && seen.at(-1) !== text) seen.push(text);
			requestAnimationFrame(look);
		})();
	});
	await expect(page.locator(curtain)).toHaveCount(0, { timeout: 8000 });
	await page.getByRole('button', { name: 'Play again' }).click();
	await expect(page.locator(curtain)).toHaveCount(1);
	await expect(page.locator(curtain)).toHaveCount(0, { timeout: 8000 });
	const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
	expect(seen.slice(-3)).toEqual(['3', '2', '1']);
});

for (const how of ['a click', 'a key'] as const) {
	test(`${how} skips it`, async ({ page }) => {
		await page.goto('/cinematicpreloader', { waitUntil: 'networkidle' });
		await page.getByLabel(/Countdown/).fill('4500');
		await page.getByRole('button', { name: 'Play it full size' }).click();
		const full = page.locator('.curtain').first();
		await expect(full).toBeVisible();
		if (how === 'a click') await full.click();
		else await page.keyboard.press('Escape');
		await expect(page.locator('body > div > .curtain, .curtain:not(.cp-window *)')).toHaveCount(0, { timeout: 1500 });
	});
}

/** Counts clicks on a button, so we can tell whether a key press reached it. */
async function countClicks(page: Page, name: string) {
	const button = page.getByRole('button', { name });
	await button.evaluate((el) => {
		el.dataset.clicks = '0';
		el.addEventListener('click', () => (el.dataset.clicks = String(Number(el.dataset.clicks) + 1)));
	});
	return button;
}

for (const key of ['Enter', 'Space']) {
	test(`${key} skips it without pressing the button underneath`, async ({ page }) => {
		await page.goto('/cinematicpreloader', { waitUntil: 'networkidle' });
		await expect(page.locator('.curtain')).toHaveCount(0, { timeout: 8000 });
		await page.getByLabel(/Countdown/).fill('4500');
		const button = await countClicks(page, 'Play it full size');
		await button.focus();
		await page.keyboard.press(key);
		await expect(page.locator('.curtain')).toHaveCount(1);
		await page.waitForTimeout(300);
		await page.keyboard.press(key);
		await page.waitForTimeout(100);
		await page.keyboard.press(key); // Still sliding away, so still covering the button.
		await expect(page.locator('.curtain')).toHaveCount(0, { timeout: 1500 });
		await expect(button).toHaveAttribute('data-clicks', '1');
		await page.keyboard.press(key);
		await expect(button).toHaveAttribute('data-clicks', '2');
	});

	for (const why of ['less motion', 'no animations'] as const) {
		test(`${key} works normally with ${why}, as there is no curtain`, async ({ page }) => {
			if (why === 'less motion') await page.emulateMedia({ reducedMotion: 'reduce' });
			await page.goto('/cinematicpreloader', { waitUntil: 'networkidle' });
			if (why === 'no animations') await page.addStyleTag({ content: '* { animation: none !important }' });
			const button = await countClicks(page, 'Play again');
			await button.focus();
			await page.keyboard.press(key);
			await expect(button).toHaveAttribute('data-clicks', '1');
		});
	}
}

test('Tab skips it and still moves along', async ({ page }) => {
	await page.goto('/cinematicpreloader', { waitUntil: 'networkidle' });
	await expect(page.locator('.curtain')).toHaveCount(0, { timeout: 8000 });
	await page.getByLabel(/Countdown/).fill('4500');
	const button = page.getByRole('button', { name: 'Play again' });
	await button.click();
	await button.focus();
	await page.keyboard.press('Tab');
	await expect(page.locator('.curtain')).toHaveCount(0, { timeout: 1500 });
	await expect(button).not.toBeFocused();
});

test('the ring is round, central and fits', async ({ page }) => {
	await page.goto('/cinematicpreloader', { waitUntil: 'networkidle' });
	await page.getByLabel(/Countdown/).fill('4500');
	for (const name of ['Play again', 'Play it full size']) {
		await page.getByRole('button', { name }).click();
		const ring = await page.locator('.curtain:last-of-type .film, .curtain .film').first().evaluate((film) => {
			const style = getComputedStyle(film, '::before');
			const one = film.querySelector('span')!.getBoundingClientRect();
			const box = film.getBoundingClientRect();
			return {
				width: parseFloat(style.width),
				height: parseFloat(style.height),
				smallest: Math.min(box.width, box.height),
				offCentre: Math.abs(one.x + one.width / 2 - (box.x + box.width / 2))
			};
		});
		expect(Math.abs(ring.width - ring.height)).toBeLessThan(1);
		expect(ring.width).toBeLessThan(ring.smallest);
		expect(ring.offCentre).toBeLessThan(1);
		await page.keyboard.press('Escape');
		await expect(page.locator('.curtain')).toHaveCount(0);
	}
});

test('never appears for people who prefer less motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/cinematicpreloader', { waitUntil: 'networkidle' });
	await expect(page.locator(curtain)).toBeHidden();
	await expect(page.locator('.cp-window h3')).toBeVisible();
});
