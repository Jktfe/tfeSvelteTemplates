import { expect, test, type Locator, type Page } from '@playwright/test';

// By its label, as Playwright's getByRole doesn't look at labels for a <progress>.
const bar = (page: Page, name: string) => page.getByLabel(name);
const wardrobe = (page: Page) => bar(page, 'Flat-pack wardrobe');
const kettle = (page: Page) => bar(page, 'Kettle, being watched');
const open = (page: Page) => page.goto('/progressbar', { waitUntil: 'networkidle' });
const carryOn = async (page: Page, times: number) => {
	for (let i = 0; i < times; i++) await page.getByRole('button', { name: 'Carry on' }).click();
};
const style = (el: Locator, name: string) => el.evaluate((node, name) => getComputedStyle(node).getPropertyValue(name), name);
/** How much of the bar is painted, as a percentage. */
const full = async (el: Locator) => parseFloat(await style(el, 'background-size'));

test('the wardrobe gets built, goes backwards, and has screws left over', async ({ page }) => {
	await open(page);
	await expect(wardrobe(page)).toHaveAttribute('aria-valuetext', '0 of 12 pieces');
	const button = page.locator('.wardrobe button');
	const place = () => button.evaluate((el: HTMLElement) => el.offsetTop - el.parentElement!.offsetTop);
	const top = await place();

	await carryOn(page, 2);
	await expect(page.locator('.wardrobe').getByRole('status')).toHaveText('Dave can’t find the Allen key.');
	await expect(wardrobe(page)).not.toHaveAttribute('value');
	expect(await style(wardrobe(page), 'animation-name')).toContain('drift');

	await carryOn(page, 1);
	await expect.poll(() => full(wardrobe(page))).toBeCloseTo(58.3, 0);
	await carryOn(page, 1);
	await expect.poll(() => full(wardrobe(page))).toBeCloseTo(33.3, 0);
	await carryOn(page, 2);
	await expect.poll(() => full(wardrobe(page))).toBe(100);
	await expect(page.locator('.wardrobe').getByRole('status')).toContainText('They’re spares.');
	expect(await place()).toBe(top); // The button hasn't moved.

	await page.getByRole('button', { name: 'Build another one' }).click();
	await expect(wardrobe(page)).toHaveAttribute('aria-valuetext', '0 of 12 pieces');
});

test('it slides to a new number', async ({ page }) => {
	await open(page);
	await carryOn(page, 3);
	await expect.poll(() => full(wardrobe(page))).toBeCloseTo(58.3, 0);
	const widths = await wardrobe(page).evaluate(async (el) => {
		const seen: number[] = [];
		document.querySelector<HTMLButtonElement>('.wardrobe button')!.click();
		for (let i = 0; i < 60; i++) {
			await new Promise(requestAnimationFrame);
			seen.push(parseFloat(getComputedStyle(el).backgroundSize));
		}
		return seen;
	});
	expect(widths.some((width) => width > 35 && width < 57)).toBe(true);
});

test('it says 99% until it’s finished', async ({ page }) => {
	await open(page);
	await expect(bar(page, 'Nearly there, says the computer')).toHaveAttribute('aria-valuetext', '99%');
});

test('with less motion, nothing moves, and not knowing doesn’t look like a real amount', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	expect(await style(kettle(page), 'animation-name')).toBe('none');
	expect(await style(kettle(page), 'background-image')).toContain('repeating-linear-gradient');
	expect(await style(wardrobe(page), 'transition-duration')).toBe('0s');
});

test('high contrast still shows it', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can pretend.');
	await page.emulateMedia({ forcedColors: 'active' });
	await open(page);
	const nearly = bar(page, 'Nearly there, says the computer');
	expect(await style(nearly, 'forced-color-adjust')).toBe('none');
	expect(await style(nearly, 'background-image')).toContain('gradient');
	expect(await style(nearly, 'border-top-color')).not.toBe('rgba(0, 0, 0, 0)');
});

test('it fills from the right on a page that reads that way', async ({ page }) => {
	await open(page);
	expect(await style(wardrobe(page), 'background-position')).toMatch(/^(0%|left)/);
	await page.locator('html').evaluate((el) => el.setAttribute('dir', 'rtl'));
	expect(await style(wardrobe(page), 'background-position')).toMatch(/^(100%|right)/);
});

test('it has no box of its own, and takes up room in a row', async ({ page }) => {
	await open(page);
	const box = page.locator('.wardrobe .how-far');
	expect(await style(box, 'background-color')).toBe('rgba(0, 0, 0, 0)');
	// Its heading and the bar, side by side.
	await page.locator('.wardrobe').evaluate((el) => {
		el.style.display = 'flex';
		el.querySelectorAll('p, button').forEach((extra) => extra.remove());
	});
	expect((await wardrobe(page).boundingBox())!.width).toBeGreaterThan(60);
});

test('printing keeps the full part, which is a background', async ({ page }) => {
	await open(page);
	await page.emulateMedia({ media: 'print' });
	expect(await style(wardrobe(page), 'print-color-adjust')).toBe('exact');
});

test('nothing sticks out at 320px, even with a very long name and number', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 740 });
	await open(page);
	for (const words of await page.locator('.wardrobe label, .wardrobe .how-far span').all()) {
		await words.evaluate((el) => (el.textContent = 'Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch'));
	}
	for (const part of await page.locator('.how-far, .how-far > *').all()) {
		const box = await part.boundingBox();
		if (box) expect(box.x + box.width).toBeLessThanOrEqual(320);
	}
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('the name, the number and the bar are all there', async ({ page }) => {
		await page.goto('/progressbar');
		const terms = bar(page, 'Reading the terms and conditions');
		await expect(terms).toHaveAttribute('aria-valuetext', 'page 1 of 412');
		await expect(bar(page, 'Nearly there, says the computer')).toHaveAttribute('style', /99\.6%/);
	});
});
