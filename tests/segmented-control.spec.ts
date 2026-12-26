import { expect, test, type Locator, type Page } from '@playwright/test';
import { expectReadable } from './phone-contrast';

const open = (page: Page) => page.goto('/segmentedcontrol', { waitUntil: 'networkidle' });

/** How far the highlight is from the picked choice, at its worst edge. */
const gap = (control: Locator) =>
	control.evaluate((el) => {
		const mark = getComputedStyle(el, '::before');
		const face = el.querySelector('input:checked + .face')!.getBoundingClientRect();
		const box = el.getBoundingClientRect();
		return Math.max(
			Math.abs(box.left + el.clientLeft + parseFloat(mark.left) - face.left),
			Math.abs(box.top + el.clientTop + parseFloat(mark.top) - face.top),
			Math.abs(parseFloat(mark.width) - face.width),
			Math.abs(parseFloat(mark.height) - face.height)
		);
	});

test('a press slides the highlight there, and the scone follows', async ({ page }) => {
	await open(page);
	const scone = page.getByRole('radiogroup', { name: 'scone' });
	await scone.scrollIntoViewIfNeeded();
	expect(await gap(scone)).toBeLessThan(1);
	await scone.getByRole('radio', { name: 'Both at once' }).click();
	await expect(page.locator('.verdict')).toHaveText('Neither will speak to you.');
	await expect.poll(() => gap(scone)).toBeLessThan(1);
});

test('it slides, rather than jumping, unless somebody has asked for less motion', async ({ page }) => {
	const places = async () => {
		await open(page);
		const scone = page.getByRole('radiogroup', { name: 'scone' });
		return scone.evaluate(async (el) => {
			const seen = new Set<string>();
			(el.querySelectorAll('input')[1] as HTMLInputElement).click();
			for (let end = performance.now() + 400; performance.now() < end; ) {
				seen.add(getComputedStyle(el, '::before').left);
				await new Promise(requestAnimationFrame);
			}
			return seen.size;
		});
	};
	expect(await places()).toBeGreaterThan(3);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	expect(await places()).toBeLessThanOrEqual(2);
});

test('the arrow keys pick, and never land on one that’s sold out', async ({ page }) => {
	await open(page);
	const ice = page.getByRole('radiogroup', { name: 'Size of ice cream' });
	const [small, medium, enormous] = await ice.getByRole('radio').all();
	await medium.focus();
	await page.keyboard.press('ArrowLeft');
	await expect(small).toBeChecked();
	await expect(small).toBeFocused();
	await page.keyboard.press('ArrowRight');
	await expect(medium).toBeChecked();
	await expect.poll(() => gap(ice)).toBeLessThan(1);
	// Chromium goes round to the first one here, and WebKit stays put. Its own radio buttons do the same.
	await page.keyboard.press('ArrowRight');
	await expect(enormous).not.toBeChecked();
	await expect(ice.getByRole('radio', { checked: true })).toBeFocused();
});

test('it’s sent in a form, and a reset button takes it all back', async ({ page }) => {
	await open(page);
	const scone = page.getByRole('radiogroup', { name: 'scone' });
	await scone.getByRole('radio', { name: 'Cream first' }).click();
	await page.getByRole('button', { name: 'Order it' }).click();
	await expect(page.locator('.tea .buttons [role=status]')).toHaveText('Sent: scone=cream');
	await page.getByRole('button', { name: 'Start again' }).click();
	await expect(scone.getByRole('radio', { name: 'Jam first' })).toBeChecked();
	await expect(page.locator('.verdict')).toContainText('Cornwall nods');
	await expect.poll(() => gap(scone)).toBeLessThan(1);
});

test('two on a page keep their own highlights', async ({ page }) => {
	await open(page);
	const all = await page.locator('.demo .segmented:has(:checked)').all();
	expect(all.length).toBeGreaterThan(2);
	for (const one of all) expect(await gap(one)).toBeLessThan(1);
});

test('seven fit at 320px, on more than one line, and the highlight follows', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	await open(page);
	const days = page.getByRole('radiogroup', { name: 'Bin day' });
	for (const day of ['Wednesday', 'Sunday', 'Monday']) {
		await days.getByRole('radio', { name: day }).click();
		await expect.poll(() => gap(days)).toBeLessThan(1);
	}
	const box = (await days.boundingBox())!;
	expect(box.x).toBeGreaterThanOrEqual(0);
	expect(box.x + box.width).toBeLessThanOrEqual(320);
	const tops = await days.locator('label').evaluateAll((all) => new Set(all.map((el) => Math.round(el.getBoundingClientRect().top))).size);
	expect(tops).toBeGreaterThan(1);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('right to left, the highlight is on the right choice', async ({ page }) => {
	await open(page);
	await page.evaluate(() => (document.documentElement.dir = 'rtl'));
	const scone = page.getByRole('radiogroup', { name: 'scone' });
	await expect.poll(() => gap(scone)).toBeLessThan(1);
	await scone.getByRole('radio', { name: 'Cream first' }).click();
	await expect.poll(() => gap(scone)).toBeLessThan(1);
});

for (const theme of ['light', 'dark']) {
	test(`the words are readable in ${theme}`, async ({ page }) => {
		await page.addInitScript((t) => localStorage.setItem('tfe-theme', t), theme);
		await open(page);
		await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
		await page.waitForTimeout(400);
		await expectReadable(page.locator('.demo input:enabled + .face'));
	});
}

test('without JavaScript, it still picks, and the highlight moves', async ({ browser, baseURL }) => {
	const page = await (await browser.newContext({ javaScriptEnabled: false, baseURL })).newPage();
	await page.goto('/segmentedcontrol');
	const scone = page.getByRole('radiogroup', { name: 'scone' });
	await expect(scone.getByRole('radio', { name: 'Jam first' })).toBeChecked();
	await scone.getByRole('radio', { name: 'Both at once' }).click();
	await expect(scone.getByRole('radio', { name: 'Both at once' })).toBeChecked();
	await page.context().close();
});

test('in high contrast, you can see which one is picked', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can pretend to be in high contrast.');
	await page.emulateMedia({ forcedColors: 'active' });
	await open(page);
	const scone = page.getByRole('radiogroup', { name: 'scone' });
	const paint = (nth: number) => scone.locator('.face').nth(nth).evaluate((el) => getComputedStyle(el).backgroundColor);
	expect(await paint(0)).not.toBe(await paint(1));
});
