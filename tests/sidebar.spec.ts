import { expect, test, type Page } from '@playwright/test';
import { standInForAnalytics } from './analytics';

const PHONE = 640;

test.beforeEach(async ({ page }) => {
	await standInForAnalytics(page);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/sidebar', { waitUntil: 'networkidle' });
});

const app = (page: Page) => page.getByTestId('app');
const menu = (page: Page) => page.locator('dialog.phone-menu[open]');
const isPhone = (page: Page) => page.viewportSize()!.width <= PHONE;

test('shows the sidebar on wide screens and a menu button on phones', async ({ page }) => {
	const phone = isPhone(page);
	await expect(app(page).locator('.rail')).toBeVisible({ visible: !phone });
	await expect(app(page).locator('.menu-button')).toBeVisible({ visible: phone });
});

test('the phone menu covers the page, holds it still and gives focus back', async ({ page }) => {
	const button = page.getByRole('button', { name: 'Open the phone menu' });
	await button.focus();
	await page.keyboard.press('Enter');
	await expect(menu(page)).toHaveCount(1);
	const { width, height } = page.viewportSize()!;
	const box = (await menu(page).boundingBox())!;
	expect(box.x).toBe(0);
	expect(box.y).toBe(0);
	expect(box.height).toBeCloseTo(height, 0);
	expect(box.width).toBeCloseTo(Math.min(300, width * 0.85), 0);
	await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');

	await page.keyboard.press('Escape');
	await expect(menu(page)).toHaveCount(0);
	await expect(button).toBeFocused();
	await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
});

test('choosing a link closes the phone menu and changes the page', async ({ page }) => {
	await page.getByRole('button', { name: 'Open the phone menu' }).click();
	await menu(page).getByText('Ghosts').click();
	await expect(menu(page)).toHaveCount(1); // a group only opens
	await menu(page).getByText('Cellar knocker').click();
	await expect(menu(page)).toHaveCount(0);
	await expect(page).toHaveURL(/#knocker$/);
	await expect(app(page).getByRole('heading', { name: 'Cellar knocker' })).toBeVisible();
});

test('a click outside or on the cross closes the phone menu', async ({ page }) => {
	const open = page.getByRole('button', { name: 'Open the phone menu' });
	await open.click();
	const { width } = page.viewportSize()!;
	await page.mouse.click(100, 28); // the heading is not outside
	await expect(menu(page)).toHaveCount(1);
	await page.mouse.click(width - 10, 300);
	await expect(menu(page)).toHaveCount(0);
	await open.click();
	await menu(page).getByRole('button', { name: /^Close/ }).click();
	await expect(menu(page)).toHaveCount(0);
});

test('reopens straight after Esc, however fast you are', async ({ page }) => {
	const open = page.getByRole('button', { name: 'Open the phone menu' });
	await open.click();
	for (let i = 0; i < 10; i++) {
		await page.keyboard.press('Escape');
		await open.evaluate((el: HTMLElement) => el.click());
	}
	// It is still open once every late "close" has arrived.
	await page.waitForTimeout(300);
	await expect(menu(page)).toHaveCount(1);
	await expect(menu(page).getByText('Tonight')).toBeVisible();
});

test('widening the screen closes the phone menu and frees the page', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 800 });
	await app(page).getByRole('button', { name: 'Open Hotel Gloom' }).click();
	await expect(menu(page)).toHaveCount(1);
	await page.setViewportSize({ width: 1000, height: 700 });
	await expect(menu(page)).toHaveCount(0);
	await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
});

test('going back closes the phone menu', async ({ page }) => {
	await page.goto('/sidebar#rooms', { waitUntil: 'networkidle' });
	await page.goto('/sidebar#knocker', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Open the phone menu' }).click();
	await expect(menu(page)).toHaveCount(1);
	await page.goBack();
	await expect(menu(page)).toHaveCount(0);
});

test('the phone menu works without any JavaScript', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL, viewport: { width: 390, height: 800 } });
	const page = await context.newPage();
	await page.goto('/sidebar');
	await app(page).getByRole('button', { name: 'Open Hotel Gloom' }).click();
	await expect(menu(page).getByRole('link', { name: 'Rooms' })).toBeVisible();
	await context.close();
});

test('a tap leaves nothing lit', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ hasTouch: true, baseURL, viewport: { width: 1000, height: 800 } });
	const page = await context.newPage();
	await page.goto('/sidebar', { waitUntil: 'networkidle' });
	await app(page).getByRole('button', { name: 'Collapse sidebar' }).tap();
	const unfold = app(page).getByRole('button', { name: 'Expand sidebar' });
	// Only a device that can hover should light up under a pointer.
	const canHover = await page.evaluate(() => matchMedia('(hover: hover)').matches);
	if (!canHover) await expect(unfold).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
	await context.close();
});

test('icons can be your own drawings, and screen readers skip them', async ({ page }) => {
	if (isPhone(page)) await app(page).getByRole('button', { name: 'Open Hotel Gloom' }).click();
	const list = isPhone(page) ? menu(page) : app(page).locator('.rail');
	const rooms = list.getByRole('link', { name: 'Rooms', exact: true });
	await expect(rooms.locator('[aria-hidden="true"] svg')).toBeVisible();
});

test('icons you draw keep your site’s own colours', async ({ page }) => {
	const seen = await app(page).evaluate((el) => {
		const names = ['--accent', '--bg', '--fg', '--line'];
		for (const name of names) el.style.setProperty(name, 'tomato');
		const icon = getComputedStyle(el.querySelector('.rail .icon svg')!);
		return names.map((name) => icon.getPropertyValue(name));
	});
	expect(seen).toEqual(['tomato', 'tomato', 'tomato', 'tomato']);
});

test('folded, every word is there under its icon, even in big text', async ({ page }) => {
	test.skip(isPhone(page), 'Phones have no folded sidebar.');
	await app(page).getByRole('button', { name: 'Collapse sidebar' }).click();
	// No room for the heading, so only the arrow is left.
	await expect(app(page).locator('.rail .title')).toBeHidden();
	for (const size of ['100%', '200%']) {
		await page.locator('html').evaluate((el, s) => (el.style.fontSize = s), size);
		const cut = await app(page).locator('.rail .label').evaluateAll((labels) =>
			labels
				.filter((el) => el.checkVisibility())
				.filter((el) => {
					const word = el.getBoundingClientRect();
					const icon = el.previousElementSibling!.getBoundingClientRect();
					const rail = el.closest('.rail')!.getBoundingClientRect();
					return word.top < icon.bottom - 1 || word.right > rail.right || el.scrollWidth > el.clientWidth + 1;
				})
				.map((el) => el.textContent)
		);
		expect(cut).toEqual([]);
	}
});

test('a folded group unfolds the sidebar and shows its links', async ({ page }) => {
	test.skip(isPhone(page), 'Phones have no folded sidebar.');
	const rail = app(page).locator('.rail');
	const width = () => rail.evaluate((el) => el.getBoundingClientRect().width);
	const wide = await width();
	// Closed first, then already open: either way its links end up showing.
	for (let i = 0; i < 2; i++) {
		await app(page).getByRole('button', { name: 'Collapse sidebar' }).click();
		await expect.poll(width).toBeLessThan(wide / 2);
		await rail.locator('summary').click();
		await expect.poll(width).toBe(wide);
		await expect(rail.getByText('Cellar knocker')).toBeVisible();
	}
});

test('the words stay in one piece while it slides open', async ({ page }) => {
	test.skip(isPhone(page), 'Phones have no folded sidebar.');
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await app(page).getByRole('button', { name: 'Collapse sidebar' }).click();
	const rail = app(page).locator('.rail');
	await expect.poll(() => rail.evaluate((el) => el.getBoundingClientRect().width)).toBeLessThan(100);
	const [early, settled] = await rail.evaluate(async (el) => {
		const group = el.querySelector('details')!;
		el.querySelector('summary')!.click();
		const frame = () => new Promise((done) => requestAnimationFrame(done));
		await frame();
		await frame();
		const early = group.getBoundingClientRect().height;
		await new Promise((done) => setTimeout(done, 600));
		return [early, group.getBoundingClientRect().height];
	});
	expect(early).toBe(settled);
});

test('groups in the phone menu leave the folded sidebar alone', async ({ page }) => {
	test.skip(isPhone(page), 'This needs both sizes, and starts on a wide screen.');
	await app(page).getByRole('button', { name: 'Collapse sidebar' }).click();
	await page.setViewportSize({ width: 375, height: 667 });
	await app(page).getByRole('button', { name: 'Open Hotel Gloom' }).click();
	await menu(page).locator('summary').click();
	await expect(menu(page).locator('details')).toHaveAttribute('open');
	await expect(app(page).locator('.rail')).toHaveClass(/collapsed/);
});

test('on a long page it stays put without any help', async ({ page }) => {
	test.skip(isPhone(page), 'Phones have a menu button instead.');
	await app(page).evaluate((el) => {
		el.style.height = 'auto';
		el.style.overflow = 'visible';
		(el.querySelector('.sbd-screen') as HTMLElement).style.height = '3000px';
	});
	const rail = app(page).locator('.rail');
	const top = () => rail.evaluate((el) => el.getBoundingClientRect().top);
	await rail.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + 600));
	await expect.poll(async () => Math.round(await top())).toBe(0);
	expect(await rail.evaluate((el) => el.getBoundingClientRect().height)).toBe(page.viewportSize()!.height);
});

test('arrives folded after a reload, without ever being wide', async ({ page }) => {
	test.skip(isPhone(page), 'Phones have no folded sidebar.');
	await app(page).getByRole('button', { name: 'Collapse sidebar' }).click();
	const narrow = () => app(page).locator('.rail').evaluate((el) => el.getBoundingClientRect().width);
	await expect.poll(narrow).toBeLessThan(100);
	await page.addInitScript(() => {
		const seen: number[] = ((window as unknown as { widths: number[] }).widths = []);
		const look = () => {
			const rail = document.querySelector('[data-testid="app"] .rail');
			if (rail) seen.push(rail.getBoundingClientRect().width);
			if (seen.length < 60) requestAnimationFrame(look);
		};
		requestAnimationFrame(look);
	});
	await page.reload({ waitUntil: 'networkidle' });
	await expect.poll(narrow).toBeLessThan(100);
	const widths = await page.evaluate(() => (window as unknown as { widths: number[] }).widths);
	expect(Math.max(...widths)).toBeLessThan(100);
});

test('follows the page, section and system theme', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
	await page.getByRole('button', { name: 'Open the phone menu' }).click();
	const colour = () => menu(page).evaluate((el) => getComputedStyle(el).backgroundColor);
	const html = page.locator('html');
	const site = page.locator('.app');
	const light = 'rgb(255, 255, 255)';
	const dark = 'rgb(20, 22, 28)';
	await html.evaluate((el) => el.setAttribute('data-theme', 'dark'));
	await expect.poll(colour).toBe(dark);
	await site.evaluate((el) => el.setAttribute('data-theme', 'light'));
	await expect.poll(colour).toBe(light);
	await site.evaluate((el) => el.removeAttribute('data-theme'));
	await html.evaluate((el) => el.removeAttribute('data-theme'));
	await expect.poll(colour).toBe(light);
	await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
	await expect.poll(colour).toBe(dark);
});

test('focus moves to the rail when the phone trigger disappears at 641px', async ({ page }) => {
	await page.setViewportSize({ width: 640, height: 800 });
	const trigger = app(page).getByRole('button', { name: 'Open Hotel Gloom' });
	await trigger.focus();
	await page.keyboard.press('Enter');
	await menu(page).getByRole('link').first().focus();
	// The browser only reports a new width when it next draws, so let it draw the narrow page before widening it.
	await page.evaluate(() => new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn))));
	await page.setViewportSize({ width: 641, height: 800 });
	await expect(menu(page)).toHaveCount(0);
	await expect(app(page).getByRole('button', { name: 'Collapse sidebar' })).toBeFocused();
});
