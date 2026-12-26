import { expect, test, type Page } from '@playwright/test';

const bar = (page: Page) => page.getByRole('navigation', { name: 'Main' });
const menu = (page: Page) => page.getByRole('dialog', { name: 'Menu' });
const menuButton = (page: Page) => page.getByRole('button', { name: 'Menu', exact: true });
const inMenu = (page: Page) => page.evaluate(() => !!document.activeElement?.closest('.navbar-menu'));

test.describe('the village', () => {
	test.beforeEach(({ page }) => page.goto('/navbar/sandbox', { waitUntil: 'networkidle' }).then(() => {}));

	test('links sit in the bar when they fit, and move into the menu when they don’t', async ({ page }) => {
		await page.setViewportSize({ width: 1000, height: 700 });
		await expect(bar(page).getByRole('link')).toHaveText(['Shops (1)', 'Things to do (closed)']);

		// It isn't a fixed width: larger text needs more room.
		await page.addStyleTag({ content: 'html { font-size: 200% }' });
		await expect(bar(page)).toBeHidden();
		await page.addStyleTag({ content: 'html { font-size: 100% !important }' });
		await expect(bar(page)).toBeVisible();

		await page.setViewportSize({ width: 360, height: 700 });
		await expect(bar(page)).toBeHidden();
		await menuButton(page).click();
		await expect(menu(page).getByRole('link', { name: 'Shops (1)' })).toBeVisible();
	});

	test('it fits a small phone with doubled text, and nothing overlaps', async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 700 });
		await page.addStyleTag({ content: 'html { font-size: 200% }' });
		// The row of links leaves a moment after the page narrows, so wait for it before counting what's left.
		await expect(bar(page)).toBeHidden();
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

		const boxes = [];
		for (const part of await page.locator('.navbar > div').locator('a:visible, button:visible').all()) boxes.push((await part.boundingBox())!);
		expect(boxes.length).toBe(3);
		for (const a of boxes) {
			expect(a.width).toBeGreaterThanOrEqual(44);
			for (const b of boxes) {
				if (a === b) continue;
				const apart = a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
				expect(apart).toBe(true);
			}
		}
	});

	test('the page people are on is marked, and only its group is open', async ({ page }) => {
		await menuButton(page).click();
		await menu(page).getByText('The goose', { exact: true }).click();
		await menu(page).getByRole('link', { name: 'Report a goose' }).click();
		await expect(menu(page)).toBeHidden();
		await expect(page.getByRole('heading', { name: 'Report a goose' })).toBeVisible();

		await menuButton(page).click();
		await expect(menu(page).locator('[aria-current="page"]:visible')).toHaveText('Report a goose');
		await menu(page).getByText('Parish council', { exact: true }).click();
		await expect(menu(page).getByRole('link', { name: 'Bins' })).toBeVisible();
		await expect(menu(page).getByRole('link', { name: 'Report a goose' })).toBeHidden();
	});

	test('it slides away, instead of vanishing', async ({ page, browserName }) => {
		await page.emulateMedia({ reducedMotion: 'no-preference' });
		await menuButton(page).click();
		await page.waitForTimeout(400); // It has finished sliding in.
		const places = await page.locator('.navbar-menu').evaluate(async (el: HTMLDialogElement) => {
			el.close();
			const places: number[] = [];
			const start = performance.now();
			while (performance.now() - start < 500) {
				await new Promise(requestAnimationFrame);
				if (getComputedStyle(el).display !== 'none') places.push(innerWidth - el.getBoundingClientRect().left);
			}
			return places;
		});
		test.skip(browserName === 'webkit' && places.length < 2, 'Older browsers just close it.');
		expect(places.filter((shown) => shown > 5 && shown < 250).length).toBeGreaterThan(2);
		await expect(page.locator('.navbar-menu')).toBeHidden();
	});
});

test('the keyboard skips the closed menu, stays in the open one, and goes back to the button', async ({ page, browserName }) => {
	await page.goto('/pagination', { waitUntil: 'networkidle' });
	const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'; // Safari only visits links with Alt held.
	for (let i = 0; i < 12; i++) {
		await page.keyboard.press(tab);
		expect(await inMenu(page)).toBe(false);
	}

	await menuButton(page).focus();
	await page.keyboard.press('Enter');
	await expect(menu(page)).toBeVisible();
	// Backwards from the start is where people used to get out. The browser's own buttons are allowed.
	for (const key of [`Shift+${tab}`, `Shift+${tab}`, `Shift+${tab}`, tab, tab, tab, tab]) {
		await page.keyboard.press(key);
		expect(await page.evaluate(() => !document.activeElement?.closest('main, .navbar > div'))).toBe(true);
	}
	await page.keyboard.press('Escape');
	await expect(menu(page)).toBeHidden();
	await expect(menuButton(page)).toBeFocused();

	await page.keyboard.press('Enter');
	await menu(page).getByRole('button', { name: 'Close menu' }).click();
	await expect(menu(page)).toBeHidden();
	await expect(menuButton(page)).toBeFocused();
});

test('an empty part of the menu is still the menu', async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 1000 });
	await page.goto('/navbar/sandbox', { waitUntil: 'networkidle' });
	await menuButton(page).click();
	await page.waitForTimeout(400); // It has finished sliding in.
	await page.mouse.click(700, 950); // Well below the last link.
	await page.waitForTimeout(400);
	await expect(menu(page)).toBeVisible();
	await page.mouse.click(20, 950);
	await expect(menu(page)).toBeHidden();
});

test('the menu closes when the page changes behind it', async ({ page }) => {
	await page.goto('/pagination', { waitUntil: 'networkidle' });
	await menuButton(page).click();
	await menu(page).getByRole('link', { name: 'Sidebar', exact: true }).click();
	await expect(page).toHaveURL(/\/sidebar$/);
	await menuButton(page).click();
	await expect(menu(page)).toBeVisible();
	await page.goBack();
	await expect(page).toHaveURL(/\/pagination$/);
	await expect(menu(page)).toBeHidden();
});

test('a click outside closes the menu, and the page behind holds still', async ({ page }) => {
	await page.goto('/pagination', { waitUntil: 'networkidle' });
	await menuButton(page).click();
	await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');
	await page.mouse.click(5, 300);
	await expect(menu(page)).toBeHidden();
	await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
});

test('the menu opens without any JavaScript', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/pagination');
	await menuButton(page).click();
	await expect(menu(page).getByRole('link', { name: 'Pagination' })).toBeVisible();
	await context.close();
});

test('our own site can still search, change theme and go places', async ({ page }) => {
	await page.goto('/pagination', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Switch to dark theme' }).click();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	await page.reload({ waitUntil: 'networkidle' });
	await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();

	await page.getByRole('button', { name: /^Search \d+ components$/ }).click();
	await page.getByRole('combobox').fill('speeddial');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/speeddial$/);

	await menuButton(page).click();
	await expect(menu(page).locator('[aria-current="page"]')).toHaveText('SpeedDial');
	await menu(page).getByRole('link', { name: 'Drawer', exact: true }).click();
	await expect(page).toHaveURL(/\/drawer$/);
	await expect(menu(page)).toBeHidden();
});

test('nothing jumps when the JavaScript arrives', async ({ browser, baseURL }) => {
	for (const width of [1000, 360]) {
		const places = [];
		for (const javaScriptEnabled of [false, true]) {
			const context = await browser.newContext({ javaScriptEnabled, baseURL, viewport: { width, height: 700 } });
			const page = await context.newPage();
			await page.goto('/navbar/sandbox', { waitUntil: 'networkidle' });
			const box = async (selector: string) => (await page.locator(selector).first().boundingBox())!;
			const row = await box('.start nav');
			const link = await box('.start nav a');
			places.push({ home: await box('.start .home'), help: await box('.bell'), link });

			// Links that don't fit are on the row below, which is cut off.
			const inSight = link.y < row.y + row.height - 0.5;
			expect(inSight).toBe(width === 1000);
			await context.close();
		}
		expect(places[1]).toEqual(places[0]);
	}
});

test('the first link gets focus when all links fit and the menu button disappears', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.goto('/navbar/sandbox?plain', { waitUntil: 'networkidle' });
	await menuButton(page).focus();
	await page.keyboard.press('Enter');
	await menu(page).getByRole('link', { name: 'Shops (1)' }).focus();
	await page.setViewportSize({ width: 1000, height: 700 });
	await expect(menuButton(page)).toHaveCount(0);
	await expect(menu(page)).toBeHidden();
	await expect(bar(page).getByRole('link').first()).toBeFocused();
});
