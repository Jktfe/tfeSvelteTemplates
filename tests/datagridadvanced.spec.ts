import { expect, test, type Page } from '@playwright/test';

const book = (page: Page) => page.getByRole('region', { name: 'Guest book' });
// Newer versions of SVAR put a colon in front of any id that's text.
const cells = (page: Page, column: string) => book(page).locator(`[data-row-id]:is([data-col-id="${column}"], [data-col-id=":${column}"])`);
const heading = (page: Page, name: string) => book(page).getByRole('columnheader', { name });

async function open(page: Page) {
	await page.goto('/datagrid', { waitUntil: 'networkidle' });
	await expect(cells(page, 'name').first()).toBeVisible();
	await book(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
}

test('ten thousand guests, but only the ones you can see are drawn', async ({ page }) => {
	await open(page);
	expect(await cells(page, 'name').count()).toBeLessThan(60);
	await book(page).locator('.wx-scroll').evaluate((el) => (el.scrollTop = el.scrollHeight));
	await expect(book(page).locator('[data-row-id="10000"]').first()).toBeVisible();
});

test('searching and editing keep your sorting', async ({ page }) => {
	await open(page);
	await heading(page, 'Guest').click();
	await expect(heading(page, 'Guest')).toHaveAttribute('aria-sort', 'ascending');
	await expect(cells(page, 'name').first()).toHaveText('Ada Ash');

	const room = cells(page, 'room').first();
	await room.click();
	await room.click();
	await book(page).locator('.wx-editor input').fill('Room 13');
	await page.keyboard.press('Enter');
	await expect(book(page).getByRole('status')).toHaveText('Saved Room.');
	await expect(room).toHaveText('Room 13');
	await expect(cells(page, 'name').first()).toHaveText('Ada Ash');

	await book(page).getByRole('searchbox').fill('kettle');
	await expect(cells(page, 'name').first()).toHaveText('Ada Kettle');
	await expect(heading(page, 'Guest')).toHaveAttribute('aria-sort', 'ascending');
});

test('you can’t cheer up a ghost', async ({ page }) => {
	await open(page);
	const mood = cells(page, 'mood').first();
	await mood.click();
	await mood.click();
	await book(page).locator('.wx-item').getByText('Happy', { exact: true }).click();
	await expect(mood).toHaveText('Happy'); // Straight away, while it's saving.
	await expect(book(page).getByRole('status')).toContainText('You can’t cheer up a ghost.');
	await expect(mood).toHaveText('See-through');
});

test('two discounts in a row, both refused, leave the real bill', async ({ page }) => {
	await open(page);
	const bill = cells(page, 'bill').first();
	await expect(bill).toHaveText('£9,488,400');
	for (const offer of ['20', '10']) {
		await bill.click();
		await bill.click();
		await book(page).locator('.wx-editor input').fill(offer);
		await page.keyboard.press('Enter');
		await expect(bill).toHaveText('£' + offer);
	}
	await expect(book(page)).toHaveAttribute('aria-busy', 'false');
	await expect(book(page).getByRole('status')).toContainText('discounts');
	await expect(bill).toHaveText('£9,488,400');
});

test('the list of moods has our colours, day and night', async ({ page }) => {
	for (const colorScheme of ['light', 'dark'] as const) {
		await page.emulateMedia({ colorScheme });
		await open(page);
		await cells(page, 'mood').first().click();
		await cells(page, 'mood').first().click();
		const list = book(page).locator(':is(.wx-popup, .wx-dropdown):has(.wx-item)');
		const paper = await book(page).locator('.sheet').evaluate((el) => getComputedStyle(el).backgroundColor);
		await expect(list).toHaveCSS('background-color', paper);
	}
});

test('columns stay put only while there’s room, and changing that loses nothing', async ({ page }) => {
	const pinned = () =>
		book(page).getByRole('columnheader').evaluateAll((all) => all.filter((el) => getComputedStyle(el).position === 'sticky').length);
	await page.setViewportSize({ width: 1280, height: 800 });
	await open(page);
	await heading(page, 'Guest').click();
	await expect(heading(page, 'Guest')).toHaveAttribute('aria-sort', 'ascending');
	await cells(page, '$ticked').first().click();
	const room = cells(page, 'room').first();
	await room.click();
	await room.click();
	await page.keyboard.press('ControlOrMeta+a');
	await page.keyboard.type('Room 7');
	await page.keyboard.press('Enter');
	await expect(room).toHaveText('Room 7');
	const guests = await cells(page, 'name').allTextContents();

	for (const [width, count] of [[375, 0], [1280, 2]]) {
		await page.setViewportSize({ width, height: 800 });
		await expect.poll(pinned).toBe(count);
		expect((await cells(page, 'name').allTextContents()).slice(0, 5)).toEqual(guests.slice(0, 5));
		await expect(heading(page, 'Guest')).toHaveAttribute('aria-sort', 'ascending');
		await expect(room).toHaveText('Room 7');
		await expect(cells(page, '$ticked').first()).toHaveText('☑');
	}
});

test('a finger can open a cell and tick a row', async ({ browser }) => {
	const context = await browser.newContext({ viewport: { width: 375, height: 760 }, hasTouch: true, isMobile: true });
	const page = await context.newPage();
	await page.goto(test.info().project.use.baseURL + '/datagrid', { waitUntil: 'networkidle' });
	const room = cells(page, 'room').nth(1);
	await room.tap();
	await page.waitForTimeout(700); // Slower than a double-tap.
	await room.tap();
	await expect(book(page).locator('.wx-editor input')).toBeFocused();
	await page.keyboard.press('Escape');

	await cells(page, '$ticked').nth(0).tap();
	await cells(page, '$ticked').nth(1).tap();
	await expect(book(page).getByRole('button', { name: 'Delete 2' })).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
	await context.close();
});

test('it all works from the keyboard', async ({ page }) => {
	await open(page);
	await cells(page, '$ticked').first().focus();
	await page.keyboard.press('Space');
	await expect(cells(page, '$ticked').first()).toHaveText('☑');
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowDown');
	await expect(cells(page, 'room').nth(1)).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(book(page).locator('.wx-editor input')).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(cells(page, 'room').nth(1)).toBeFocused();

	await page.keyboard.press('Enter');
	await book(page).locator('.wx-editor input').fill('Room 13');
	await page.keyboard.press('Enter');
	await expect(cells(page, 'room').nth(1)).toHaveText('Room 13');
	await expect(cells(page, 'room').nth(1)).toBeFocused();
});

test('it asks nobody else for anything', async ({ page }) => {
	const asked: string[] = [];
	page.on('request', (request) => asked.push(new URL(request.url()).hostname));
	await open(page);
	expect(asked.filter((host) => host.includes('svar'))).toEqual([]);
});

test('it fits a small phone with doubled text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
	expect(await book(page).evaluate((el) => el.getBoundingClientRect().right)).toBeLessThanOrEqual(320);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
