import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/drawer', { waitUntil: 'networkidle' });
});

test('one launcher opens, holds the page still and gives focus back', async ({ page }) => {
	const search = page.getByRole('button', { name: /^Search \d+ components/ }).first();
	await search.focus();
	await page.keyboard.press('ControlOrMeta+k');
	await expect(page.locator('dialog.commandk[open]')).toHaveCount(1);
	await expect(page.getByRole('combobox')).toBeFocused();
	await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');
	await page.keyboard.press('Escape');
	await expect(page.locator('dialog.commandk[open]')).toHaveCount(0);
	await expect(search).toBeFocused();
	await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
});

test('the highlighted choice stays in view, and is the one Enter opens', async ({ page }) => {
	await page.keyboard.press('ControlOrMeta+k');
	const list = page.getByRole('listbox');
	const highlighted = list.getByRole('option', { selected: true });
	for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowDown');
	// Allows for the pixel a phone can lose to rounding.
	await expect(highlighted).toBeInViewport({ ratio: 0.97 });
	// The search box has not scrolled away.
	await expect(page.getByRole('combobox')).toBeInViewport({ ratio: 1 });

	await page.getByRole('combobox').fill('scratch');
	const href = await highlighted.getAttribute('href');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(href!);
	await expect(page.locator('dialog.commandk[open]')).toHaveCount(0);
});

test('"You are here" follows you to the next page', async ({ page }) => {
	const here = page.getByRole('option', { name: 'You are here' });
	await page.keyboard.press('ControlOrMeta+k');
	await expect(here).toHaveAttribute('href', '/drawer');
	await page.getByRole('combobox').fill('scratch');
	await page.keyboard.press('Enter');
	await expect(page).not.toHaveURL('/drawer');
	await page.keyboard.press('ControlOrMeta+k');
	await expect(here).toHaveAttribute('href', new URL(page.url()).pathname);
});

test('a click outside closes it, but dragging out of the search box does not', async ({ page }) => {
	const dialog = page.locator('dialog.commandk[open]');
	await page.keyboard.press('ControlOrMeta+k');
	const box = (await page.getByRole('combobox').boundingBox())!;
	await page.mouse.move(box.x + 40, box.y + 20);
	await page.mouse.down();
	await page.mouse.move(5, box.y + 20, { steps: 4 });
	await page.mouse.up();
	await expect(dialog).toHaveCount(1);
	await page.mouse.click(5, box.y + 20);
	await expect(dialog).toHaveCount(0);
});

test('the demo has its own launcher, opened by button or hotkey', async ({ page }) => {
	await page.goto('/commandk', { waitUntil: 'networkidle' });
	const dialog = page.locator('dialog.commandk[open]');
	await page.getByRole('button', { name: 'Order something' }).click();
	await expect(dialog).toHaveAccessibleName('What would you like?');
	await page.keyboard.press('Escape');
	await page.keyboard.press('ControlOrMeta+j');
	await expect(dialog).toHaveCount(1);
	await page.getByRole('combobox').fill('dunk');
	await page.keyboard.press('Enter');
	await expect(dialog).toHaveCount(0);
	await expect(page.locator('.ckd-bill li')).toHaveText(['Biscuit £0.90']);

	// People who can't see the bill hear what went on it, even when it's the same again.
	const news = page.locator('.ckd').getByRole('status');
	await expect(news).toHaveText('Biscuit, £0.90. One thing on the bill. Total £0.90.');
	await page.keyboard.press('ControlOrMeta+j');
	await page.getByRole('combobox').fill('dunk');
	await page.keyboard.press('Enter');
	await expect(news).toHaveText('Biscuit, £0.90. 2 things on the bill. Total £1.80.');
});

test('follows the page, section and system theme', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await page.keyboard.press('ControlOrMeta+k');
	const dialog = page.locator('dialog.commandk[open]');
	const colour = () => dialog.evaluate((el) => getComputedStyle(el).backgroundColor);
	const html = page.locator('html');
	const light = 'rgb(255, 255, 255)';
	const dark = 'rgb(24, 25, 28)';
	await html.evaluate((el) => el.setAttribute('data-theme', 'dark'));
	await expect.poll(colour).toBe(dark);
	await page.locator('.app').evaluate((el) => el.setAttribute('data-theme', 'light'));
	await expect.poll(colour).toBe(light);
	await page.locator('.app').evaluate((el) => el.removeAttribute('data-theme'));
	await html.evaluate((el) => el.removeAttribute('data-theme'));
	await expect.poll(colour).toBe(light);
	await page.emulateMedia({ colorScheme: 'dark' });
	await expect.poll(colour).toBe(dark);
});

test('rows fit the launcher on sites without a global box-sizing rule', async ({ page }) => {
	await page.addStyleTag({ content: '*, *::before, *::after { box-sizing: content-box; }' });
	await page.keyboard.press('ControlOrMeta+k');
	const list = page.getByRole('listbox');
	const tooWide = await list.evaluate((el) => el.scrollWidth - el.clientWidth);
	expect(tooWide).toBe(0);
});

test('reopens straight after Esc, however fast you are', async ({ page }) => {
	const dialog = page.locator('dialog.commandk[open]');
	await page.keyboard.press('ControlOrMeta+k');
	await expect(dialog).toHaveCount(1);
	for (let i = 0; i < 15; i++) {
		await page.keyboard.press('Escape');
		await page.keyboard.press('ControlOrMeta+k');
	}
	await expect(dialog).toHaveCount(1);
	await expect(page.getByRole('combobox')).toBeFocused();
	// It is still open a moment later, once every late "close" has arrived.
	await page.waitForTimeout(300);
	await expect(dialog).toHaveCount(1);
	await page.keyboard.press('Escape');
	await expect(dialog).toHaveCount(0);
});

test('typing after scrolling down brings the highlighted choice back into view', async ({ page }) => {
	await page.keyboard.press('ControlOrMeta+k');
	const input = page.getByRole('combobox');
	await expect(input).toBeFocused();
	for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowDown');
	const list = page.getByRole('listbox');
	await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeGreaterThan(300);

	await page.keyboard.type('a');
	const chosen = page.getByRole('option', { selected: true });
	await expect(chosen).toHaveCount(1);
	await expect
		.poll(() =>
			chosen.evaluate((el) => {
				const row = el.getBoundingClientRect();
				const box = el.closest('[role="listbox"]')!.getBoundingClientRect();
				return row.top >= box.top - 1 && row.bottom <= box.bottom + 1;
			})
		)
		.toBe(true);
});

test('a second launcher waits until the first is closed', async ({ page }) => {
	await page.goto('/commandk', { waitUntil: 'networkidle' });
	const dialog = page.locator('dialog.commandk[open]');
	for (const [first, second] of [['j', 'k'], ['k', 'j']]) {
		await page.keyboard.press(`ControlOrMeta+${first}`);
		await expect(dialog).toHaveCount(1);
		const name = await dialog.getAttribute('aria-label');
		await page.keyboard.press(`ControlOrMeta+${second}`);
		await page.waitForTimeout(200);
		await expect(dialog).toHaveCount(1);
		expect(await dialog.getAttribute('aria-label')).toBe(name);

		await page.keyboard.press('Escape');
		await page.keyboard.press(`ControlOrMeta+${second}`);
		await expect(dialog).toHaveCount(1);
		await page.keyboard.press('Escape');
		await expect(dialog).toHaveCount(0);
	}
});

test('scrolling under a still pointer does not move the highlight', async ({ page }) => {
	await page.setViewportSize({ width: page.viewportSize()!.width, height: 480 });
	await page.goto('/commandk', { waitUntil: 'networkidle' });
	const button = page.getByRole('button', { name: 'Order something' });
	await button.evaluate((el) => el.scrollIntoView({ block: 'center' }));
	await button.click();
	for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowDown');
	await page.waitForTimeout(300);
	await expect(page.getByRole('option', { selected: true })).toContainText('Biscuit');
});

test('the best match comes first, and words can be in any order', async ({ page }) => {
	await page.keyboard.press('ControlOrMeta+k');
	const first = page.getByRole('option', { selected: true });
	await page.getByRole('combobox').fill('card');
	await expect(first).toHaveText(/^Card\s/); // The whole name, before CardStack.
	await page.getByRole('combobox').fill('stack card');
	await expect(first).toHaveText(/^CardStack/);
});

test('up from the first item goes to the last', async ({ page }) => {
	await page.goto('/commandk', { waitUntil: 'networkidle' });
	await page.keyboard.press('ControlOrMeta+j');
	await page.keyboard.press('ArrowUp');
	await expect(page.getByRole('option', { selected: true })).toHaveText(/^CommandK\s*You are here\s*$/);
	await page.keyboard.press('ArrowDown');
	await expect(page.getByRole('option', { selected: true })).toContainText('Pot of tea');
});

test('the close button closes it, and gives focus back', async ({ page }) => {
	await page.goto('/commandk', { waitUntil: 'networkidle' });
	const button = page.getByRole('button', { name: 'Order something' });
	await button.focus();
	await page.keyboard.press('Enter');
	await page.locator('dialog.commandk[open]').getByRole('button', { name: 'Close' }).click();
	await expect(page.locator('dialog.commandk[open]')).toHaveCount(0);
	await expect(button).toBeFocused();
});

test('when nothing is found, it says so, even for a very long word', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.keyboard.press('ControlOrMeta+k');
	const dialog = page.locator('dialog.commandk[open]');
	await page.getByRole('combobox').fill('z'.repeat(80));
	await expect(dialog.getByRole('status')).toContainText('Nothing found for “zzz');
	expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
	await expect(dialog.getByRole('button', { name: 'Close' })).toBeInViewport({ ratio: 1 });
});

test('holding a key down only counts once', async ({ page }) => {
	await page.goto('/commandk', { waitUntil: 'networkidle' });
	const dialog = page.locator('dialog.commandk[open]');
	const hold = async (key: string) => {
		for (let i = 0; i < 6; i++) await page.keyboard.down(key); // Every press after the first is a repeat.
		await page.keyboard.up(key);
	};

	await page.keyboard.down('ControlOrMeta');
	await hold('j');
	await page.keyboard.up('ControlOrMeta');
	await expect(dialog).toHaveCount(1);
	await page.keyboard.press('Escape');
	await expect(dialog).toHaveCount(0);

	// The Enter that opens it must not choose the first item as well.
	await page.getByRole('button', { name: 'Order something' }).focus();
	await hold('Enter');
	await expect(dialog).toHaveCount(1);
	await expect(page.locator('.ckd-bill')).toContainText('Nothing ordered yet.');
});

test('long names wrap on a small phone with large text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	await page.keyboard.press('ControlOrMeta+k');
	const list = page.getByRole('listbox');
	await expect(list).toBeVisible();
	expect(await list.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});

test('on a phone, each description stays on one line, so more items fit', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 400 }); // About what's left above the keyboard.
	await page.keyboard.press('ControlOrMeta+k');
	await page.getByRole('combobox').fill('card');
	const heights = await page.locator('dialog.commandk[open] .description').evaluateAll((all) => all.map((el) => el.getBoundingClientRect().height));
	expect(heights.length).toBeGreaterThan(5);
	expect(Math.max(...heights)).toBe(Math.min(...heights));
	expect(await page.getByRole('listbox').evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});

test('links to CommandPalette, which this replaced, still lead somewhere', async ({ page }) => {
	await page.goto('/commandpalette');
	await expect(page).toHaveURL('/commandk');
});

test('holding Enter on the button that opens it opens it once, then chooses once', async ({ page }) => {
	await page.goto('/commandk', { waitUntil: 'networkidle' });
	const button = page.getByRole('button', { name: 'Order something' });
	const bill = page.locator('.ckd-bill');
	const hold = async () => {
		for (let i = 0; i < 4; i++) {
			await page.keyboard.down('Enter');
			await page.waitForTimeout(40);
		}
		await page.keyboard.up('Enter');
	};
	await button.focus();
	await hold();
	await expect(page.locator('dialog.commandk[open]')).toHaveCount(1);
	await expect(bill).toContainText('Nothing ordered yet.');
	await hold();
	await expect(bill.locator('li')).toHaveText(['Pot of tea £2.80']); // Only one.
	await expect(page.locator('dialog.commandk[open]')).toHaveCount(0);
	await expect(button).toBeFocused();
});
