import { expect, test, type Page } from '@playwright/test';

const chip = (page: Page, name: RegExp) => page.locator('.fc-demo').getByRole('checkbox', { name });
const clear = (page: Page) => page.locator('.fc-demo .tfe-chips-clear').first();
const shelf = (page: Page) => page.locator('.fc-shelf li');

test.beforeEach(async ({ page }) => {
	await page.goto('/filterchips', { waitUntil: 'networkidle' });
});

test('every chip narrows the shelf, and Clear fills it again', async ({ page }) => {
	await expect(shelf(page)).toHaveCount(12);
	await chip(page, /Alive/).click();
	await expect(shelf(page)).toHaveCount(5);
	await chip(page, /Musical/).click();
	await expect(shelf(page)).toHaveCount(2);
	await expect(page.locator('.fc-said')).toHaveText('2 of 12 things');
	await chip(page, /Left-handed/).click();
	await expect(page.locator('.fc-said')).toHaveText('Nothing here is alive, musical and left-handed. Try again on Thursday.');
	await clear(page).click();
	await expect(shelf(page)).toHaveCount(12);
});

test('Clear is hidden until it is needed, and nothing moves when it appears', async ({ page }) => {
	await expect(clear(page)).toBeHidden();
	const fieldset = page.locator('.fc-demo .tfe-chips').first();
	const before = await fieldset.boundingBox();
	await chip(page, /Wet/).click();
	await expect(clear(page)).toBeVisible();
	const after = await fieldset.boundingBox();
	expect(after?.height).toBe(before?.height);
	expect(after?.width).toBe(before?.width);
});

test('pressing Clear shows no focus ring, and does not move the page', async ({ page, browserName }) => {
	await chip(page, /Wet/).click();
	await clear(page).scrollIntoViewIfNeeded();
	const before = await page.evaluate(() => scrollY);
	await clear(page).click();
	await expect(chip(page, /Alive/)).toBeFocused();
	expect(await page.evaluate(() => scrollY)).toBe(before);
	const ring = await page.locator('.fc-demo .tfe-chip').first().evaluate((el) => getComputedStyle(el).outlineStyle);
	expect(ring, browserName).toBe('none');
});

test('the keyboard can choose, clear, and see where it is', async ({ page }) => {
	await chip(page, /Asked about twice/).focus();
	await page.keyboard.press('Space');
	await expect(shelf(page)).toHaveCount(4);
	await clear(page).focus();
	await page.keyboard.press('Enter');
	await expect(chip(page, /Alive/)).toBeFocused();
	await expect(page.locator('.fc-demo .tfe-chip').first()).toHaveCSS('outline-style', 'solid');
});

test('after Clear from the keyboard, the first chip is on the screen', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	await page.goto('/', { waitUntil: 'networkidle' });
	const filters = page.locator('.t-filters');
	const first = filters.getByRole('checkbox').first();
	await filters.getByRole('checkbox').nth(1).click();
	const button = filters.getByRole('button', { name: 'Clear' });
	await button.evaluate((el) => {
		el.scrollIntoView({ block: 'center', behavior: 'instant' });
		el.focus({ preventScroll: true });
	});
	await expect(first).not.toBeInViewport();
	await page.keyboard.press('Enter');
	await expect(first).toBeFocused();
	await expect(first).toBeInViewport({ ratio: 1 });
});

test('a form sends the chosen ones, and its reset goes back to the start', async ({ page }) => {
	await chip(page, /Tartan/).click();
	const sent = () => page.locator('.fc-form').evaluate((form: HTMLFormElement) => new FormData(form).getAll('umbrella'));
	expect(await sent()).toEqual(['black', 'tartan']);
	await chip(page, /Black/).click();
	expect(await sent()).toEqual(['tartan']);
	await page.getByRole('button', { name: 'Start again' }).click();
	await expect(chip(page, /Black/)).toBeChecked();
	await expect(chip(page, /Tartan/)).not.toBeChecked();
	// And it still works afterwards.
	await chip(page, /Blue/).click();
	expect(await sent()).toEqual(['black', 'blue']);
});

test('holding Enter on Clear does not send the form', async ({ page }) => {
	const form = page.locator('.fc-form');
	await form.getByRole('button', { name: 'Clear' }).focus();
	await page.keyboard.down('Enter');
	await expect(form.getByRole('checkbox').first()).toBeFocused();
	for (let i = 0; i < 3; i++) await page.keyboard.down('Enter'); // Still held, so these are repeats.
	await page.keyboard.up('Enter');
	await expect(form.getByRole('status')).toHaveText('');
	// A fresh press still sends it, as in any form.
	await page.keyboard.press('Enter');
	await expect(form.getByRole('status')).toHaveText('Then you’ll get wet.');
});

test('a chosen chip can be told apart in high contrast', async ({ page }) => {
	await page.emulateMedia({ forcedColors: 'active' });
	await chip(page, /Alive/).click();
	const marks = page.locator('.fc-demo .tfe-chip').first().locator('path');
	await expect(marks.first()).toBeHidden();
	await expect(marks.last()).toBeVisible();
});

test('chips are big enough to press, and a very long one fits', async ({ page }) => {
	for (const box of await page.locator('.fc-demo label').all()) expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(44);
	await page.locator('.fc-demo .tfe-chip > span').first().evaluate((el) => (el.textContent = 'Unquestionably'.repeat(12)));
	expect(await page.locator('.fc-demo .tfe-chips').first().evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test("another site's rules for chips leave ours alone, and ours leave theirs", async ({ page }) => {
	const look = () => page.locator('.fc-demo .tfe-chip').first().evaluate((el) => { const s = getComputedStyle(el); return [s.padding, s.backgroundColor, s.display]; });
	const before = await look();
	await page.addStyleTag({ content: '.chip, .chips, .active, .clear, .count, .label { padding: 40px !important; background: red !important; display: none !important }' });
	expect(await look()).toEqual(before);
});

test('the home page counts what is showing', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const filters = page.locator('.t-filters');
	const said = filters.getByRole('status');
	await expect(said).toHaveText(/^All \d+ components$/);
	const total = (await said.innerText()).match(/\d+/)![0];
	const counts = (await filters.locator('.tfe-chip-count').allInnerTexts()).map(Number);
	await filters.getByRole('checkbox').nth(0).click();
	await filters.getByRole('checkbox').nth(1).click();
	await expect(said).toHaveText(`${counts[0] + counts[1]} of ${total} components`);
	await expect(page.locator('.t-cat')).toHaveCount(2);
	await filters.getByRole('button', { name: 'Clear' }).click();
	await expect(said).toHaveText(`All ${total} components`);
});

test('everything on the shelf has a photograph, and nothing is an emoji', async ({ page }) => {
	const pictures = page.locator('.fc-shelf img');
	await expect(pictures).toHaveCount(12);
	for (const picture of await pictures.all()) {
		await picture.scrollIntoViewIfNeeded();
		await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
	}
	expect(await page.locator('.fc-demo').textContent()).not.toMatch(/\p{Extended_Pictographic}/u);
});
