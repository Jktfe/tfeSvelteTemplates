import { expect, test, type Page } from '@playwright/test';

const panel = (page: Page) => page.locator('.data-filters');
const names = (page: Page) => page.locator('.dg-stage--filters').getByRole('row');

test.beforeEach(async ({ page }) => {
	await page.goto('/datagrid', { waitUntil: 'networkidle' });
	// It starts closed on a phone.
	if ((await panel(page).locator('details[open]').count()) === 0) await panel(page).locator('summary').click();
});

test('ticks, sliders and dates pick the rows, and Clear all brings everyone back', async ({ page }) => {
	const says = (words: string) => expect(page.getByRole('status').filter({ hasText: words })).toBeVisible();
	await says('All 13 staff.');
	await panel(page).getByLabel('missing').check();
	await says('hand it in at reception');
	await expect(names(page).filter({ hasText: 'Sir Reginald' })).toHaveCount(1);
	await expect(names(page).filter({ hasText: 'Mrs Cold' })).toHaveCount(0);

	await panel(page).getByLabel('Kitchen').check();
	await says('who is that behind you?');
	await expect(panel(page).getByText('2 in use')).toBeVisible();

	await panel(page).getByRole('button', { name: 'Clear all' }).click();
	await says('All 13 staff.');
	await expect(panel(page).locator('summary')).toBeFocused();

	await panel(page).getByLabel('From').fill('2025-01-01');
	await says('Just Priya.');
	await panel(page).getByRole('button', { name: 'Clear all' }).click();
	await panel(page).getByLabel('Highest salary').press('Home');
	await says('who is that behind you?');
});

test('it closes and opens from the keyboard, and Clear all works while it is closed', async ({ page }) => {
	await panel(page).getByLabel('asleep').check();
	await panel(page).locator('summary').focus();
	await page.keyboard.press('Enter');
	await expect(panel(page).getByLabel('asleep')).toBeHidden();
	await panel(page).getByRole('button', { name: 'Clear all' }).click();
	await expect(panel(page).getByLabel('asleep')).toBeHidden();
	await page.keyboard.press('Space');
	await expect(panel(page).getByLabel('asleep')).not.toBeChecked();
	await expect(panel(page).getByLabel('asleep')).toBeVisible();
});

test('it fits a small phone with doubled text, and nothing covers the title', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await panel(page).getByLabel('asleep').check();
	await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
	const { right } = await panel(page).evaluate((el) => el.getBoundingClientRect());
	for (const part of await panel(page).locator('input, button, legend, .in-use').all()) {
		expect(await part.evaluate((el) => el.getBoundingClientRect().right)).toBeLessThanOrEqual(right);
	}
	// Long words break, and Clear all has a line of its own.
	const overhang = (el: Element) => {
		const words = document.createRange();
		words.selectNodeContents(el);
		return words.getBoundingClientRect().right - el.closest('fieldset')!.getBoundingClientRect().right;
	};
	for (const words of await panel(page).locator('label, legend').all()) expect(await words.evaluate(overhang)).toBeLessThan(1);
	const title = (await panel(page).locator('summary').boundingBox())!;
	const button = (await panel(page).getByRole('button', { name: 'Clear all' }).boundingBox())!;
	expect(button.y).toBeGreaterThanOrEqual(title.y + title.height);
});

test('a slider at its end means no limit, so the rich are never hidden by surprise', async ({ page }) => {
	const countess = names(page).filter({ hasText: 'The Countess' });
	const [lowest, highest] = [panel(page).getByLabel('Lowest salary'), panel(page).getByLabel('Highest salary')];
	await expect(page.getByText('All 13 staff.')).toBeVisible();
	await lowest.press('End');
	await expect(panel(page).getByText('£100,000 or more')).toBeVisible();
	await expect(page.getByText('Just The Countess.')).toBeVisible();
	await expect(countess).toHaveCount(1);
	await lowest.press('Home');
	await highest.press('ArrowLeft');
	await expect(panel(page).getByText('Up to £95,000')).toBeVisible();
	await expect(countess).toHaveCount(0);
	await highest.press('End');
	await expect(page.getByText('All 13 staff.')).toBeVisible();
	await expect(panel(page).getByText('in use')).toHaveCount(0);
});

test('dates typed in the wrong order push each other along', async ({ page, browserName }) => {
	const [from, to] = [panel(page).getByLabel('From'), panel(page).getByLabel('To')];
	const type = async (box: typeof from, date: string) => {
		if (browserName !== 'chromium') return box.fill(date); // Only Chromium lets a test type each part.
		await box.focus();
		const [year, month, day] = date.split('-');
		const american = await page.evaluate(() => navigator.language === 'en-US');
		await page.keyboard.type((american ? month + day : day + month) + year);
	};
	await type(from, '1900-01-01');
	await type(to, '1800-01-01');
	await to.blur();
	await expect(to).toHaveValue('1800-01-01');
	await expect(from).toHaveValue('1800-01-01');

	await type(from, '1950-01-01');
	await from.blur();
	await expect(to).toHaveValue('1950-01-01');
});
