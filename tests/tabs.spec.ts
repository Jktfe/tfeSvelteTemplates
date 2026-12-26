import { expect, test, type Locator, type Page } from '@playwright/test';
import { expectReadable } from './phone-contrast';

const open = (page: Page) => page.goto('/tabs', { waitUntil: 'networkidle' });
const list = (page: Page, name: string) => page.getByRole('tablist', { name });

/** Can anybody see it? Playwright's own check doesn't know about panels hidden this way in WebKit. */
const seen = (words: Locator) => words.evaluate((el) => el.checkVisibility());

/** How far the line is from the edges of the chosen tab, at its worst. */
const gap = (names: Locator) =>
	names.evaluate((el) => {
		const mark = getComputedStyle(el, '::after');
		const tab = el.querySelector('[aria-selected=true]')!.getBoundingClientRect();
		const box = el.getBoundingClientRect();
		const left = box.left + el.clientLeft + parseFloat(mark.left);
		const bottom = box.top + el.clientTop + parseFloat(mark.top) + 3;
		return Math.max(Math.abs(left - tab.left), Math.abs(parseFloat(mark.width) - tab.width), Math.abs(bottom - tab.bottom));
	});

test('the arrow keys reach every tab, go round, and show each one', async ({ page }) => {
	await open(page);
	const tabs = list(page, 'Who ate').getByRole('tab');
	await tabs.first().focus();
	for (const [key, at] of [['ArrowRight', 1], ['ArrowRight', 2], ['ArrowRight', 3], ['ArrowRight', 0], ['ArrowLeft', 3], ['Home', 0], ['End', 3]] as const) {
		await page.keyboard.press(key);
		await expect(tabs.nth(at)).toBeFocused();
		await expect(tabs.nth(at)).toHaveAttribute('aria-selected', 'true');
	}
	expect(await seen(page.getByText('It was still warm.'))).toBe(true);
	expect(await seen(page.getByText('I always hear the tin.'))).toBe(false);
	await expect.poll(() => gap(list(page, 'Who ate'))).toBeLessThan(1);
	// One press of Tab goes to what's below, not to the next name.
	await page.keyboard.press('Shift+Tab');
	await expect(tabs.nth(2)).not.toBeFocused();
});

test('down the side, up and down move, and left and right are left alone', async ({ page }) => {
	await open(page);
	const tabs = list(page, 'In the fridge').getByRole('tab');
	await tabs.first().focus();
	await page.keyboard.press('ArrowRight');
	await expect(tabs.nth(0)).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await expect(tabs.nth(1)).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await page.keyboard.press('ArrowUp');
	await expect(tabs.nth(2)).toBeFocused();
});

test('tabs inside tabs keep their own line and keys', async ({ page }) => {
	await open(page);
	const [outer, inner] = [list(page, 'In the fridge'), list(page, 'In the door')];
	await outer.getByRole('tab', { name: 'The door' }).click();
	await inner.getByRole('tab', { name: 'Bottles' }).click();
	await expect(page.getByText('Something green.')).toBeVisible();
	await expect(outer.getByRole('tab', { name: 'The door' })).toHaveAttribute('aria-selected', 'true');
	await expect.poll(() => gap(inner)).toBeLessThan(1);
	await expect(inner).toHaveCSS('flex-direction', 'row');
});

test('a screen reader only hears about the panels that are showing', async ({ page }) => {
	await open(page);
	await expect(page.locator('.demo .panel[hidden]').first()).toBeAttached();
	await expect(page.locator('.demo .panel[hidden][role]')).toHaveCount(0);
	await expect(page.locator('.biscuit').getByRole('tabpanel', { name: 'The dog' })).toContainText('I was asleep.');
});

test('what you typed is still there when you come back', async ({ page }) => {
	await open(page);
	const note = page.getByLabel('A note for whoever ate my yoghurt');
	await note.fill('I know it was you.');
	const fridge = list(page, 'In the fridge');
	await fridge.getByRole('tab', { name: 'Salad drawer' }).click();
	expect(await seen(note)).toBe(false);
	await fridge.getByRole('tab', { name: 'Top shelf' }).click();
	await expect(note).toHaveValue('I know it was you.');
});

test('when the browser opens a panel itself, its tab is chosen too', async ({ page }) => {
	await open(page);
	const crumbs = list(page, 'Who ate').getByRole('tab', { name: 'The crumbs' });
	const panel = (await crumbs.getAttribute('aria-controls'))!;
	test.skip(!(await page.evaluate(() => 'onbeforematch' in document.body)), 'This browser can’t look inside hidden panels.');
	// Playwright can't press Ctrl+F, but going to a link inside a hidden panel opens it in just the same way.
	await page.evaluate((id) => (location.hash = id), panel);
	await expect(crumbs).toHaveAttribute('aria-selected', 'true');
	expect(await seen(page.getByText('still warm'))).toBe(true);
	expect(await seen(page.getByText('I always hear the tin.'))).toBe(false);
});

test('a form that can’t be sent opens the tab with the empty box, and goes to it', async ({ page }) => {
	await open(page);
	const tabs = list(page, 'Report a missing biscuit').getByRole('tab');
	const [gone, suspect] = [page.getByLabel('What’s gone?'), page.getByLabel('Who did it?')];
	const send = page.getByRole('button', { name: 'Tell the police' });

	// Both are empty, so stay with the one they can see.
	await send.click();
	await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');
	await gone.fill('custard cream');
	await send.click();
	await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
	await expect(suspect).toBeFocused();

	// It goes back for an earlier one, too.
	await suspect.fill('the dog');
	await tabs.nth(0).click();
	await gone.fill('');
	await tabs.nth(1).click();
	await send.click();
	await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');
	await expect(gone).toBeFocused();

	await gone.fill('custard cream');
	await send.click();
	await expect(page.locator('.report [role=status]')).toContainText('taken by the dog');
});

for (const dir of ['ltr', 'rtl']) {
	test(`down the side, the line is along the edge, beside the name (${dir})`, async ({ page }) => {
		await open(page);
		await page.evaluate((d) => (document.documentElement.dir = d), dir);
		const names = list(page, 'In the fridge');
		await names.getByRole('tab', { name: 'Salad drawer' }).click();
		await expect
			.poll(() =>
				names.evaluate((el) => {
					const mark = getComputedStyle(el, '::after');
					const tab = el.querySelector<HTMLElement>('[aria-selected=true]')!;
					const edge = getComputedStyle(el).direction === 'rtl' ? parseFloat(mark.right) : parseFloat(mark.left);
					return [Math.round(parseFloat(mark.top) - tab.offsetTop), Math.round(parseFloat(mark.height) - tab.offsetHeight), Math.round(edge), Math.round(parseFloat(mark.width))];
				})
			)
			.toEqual([0, 0, 0, 3]);
		await expect(names.getByRole('tab', { name: 'Top shelf' })).toHaveCSS(`border-${dir === 'rtl' ? 'right' : 'left'}-color`, 'rgba(0, 0, 0, 0)');
	});
}

test('right to left, the left arrow goes on', async ({ page }) => {
	await open(page);
	await page.evaluate(() => (document.documentElement.dir = 'rtl'));
	const names = list(page, 'Who ate');
	await names.getByRole('tab').first().focus();
	await page.keyboard.press('ArrowLeft');
	await expect(names.getByRole('tab').nth(1)).toBeFocused();
	await expect.poll(() => gap(names)).toBeLessThan(1);
});

test('seven fit at 320px, and hidden panels take up no room', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	await open(page);
	const names = list(page, 'Holiday reviews');
	await names.getByRole('tab', { name: 'Neptune' }).click();
	await expect.poll(() => gap(names)).toBeLessThan(1);
	for (const tab of await names.getByRole('tab').all()) {
		const box = (await tab.boundingBox())!;
		expect(box.x + box.width).toBeLessThanOrEqual(320);
		expect(box.height).toBeGreaterThanOrEqual(44);
	}
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
	const heights = await page.locator('.planets .panel[hidden]').evaluateAll((all) => all.map((el) => el.getBoundingClientRect().height));
	expect(heights).toEqual(Array(6).fill(0));
});

for (const theme of ['light', 'dark']) {
	test(`the names are readable in ${theme}`, async ({ page }) => {
		await page.addInitScript((t) => localStorage.setItem('tfe-theme', t), theme);
		await open(page);
		await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
		await expectReadable(page.locator('.demo').getByRole('tab'));
	});
}

test('without JavaScript, everything can be read', async ({ browser, baseURL }) => {
	const page = await (await browser.newContext({ javaScriptEnabled: false, baseURL })).newPage();
	await page.goto('/tabs');
	expect(await page.getByText('I always hear the tin.').boundingBox()).not.toBeNull();
	for (const panel of await page.locator('.biscuit .panel').all()) {
		await expect(panel).toHaveCSS('content-visibility', 'visible');
		expect((await panel.boundingBox())!.height).toBeGreaterThan(50);
	}
	await page.context().close();
});

test('in high contrast, the line is still there', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can pretend to be in high contrast.');
	await page.emulateMedia({ forcedColors: 'active' });
	await open(page);
	const line = await list(page, 'Who ate').evaluate((el) => {
		const mark = getComputedStyle(el, '::after');
		return [mark.borderBottomWidth, mark.borderBottomColor, getComputedStyle(document.body).backgroundColor];
	});
	expect(line[0]).toBe('3px');
	expect(line[1]).not.toBe(line[2]);
});
