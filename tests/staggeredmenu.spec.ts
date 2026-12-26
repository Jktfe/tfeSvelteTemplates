import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.goto('/staggeredmenu', { waitUntil: 'networkidle' });
});

test('takes its colours from the section around it', async ({ page }) => {
	const course = page.getByRole('link', { name: 'Soup', exact: true });
	await expect(course).toHaveCSS('color', 'rgb(16, 21, 31)');
	await course.click();
	await page.mouse.move(0, 0);
	await expect(course).toHaveCSS('color', 'rgb(138, 106, 28)');
});

test('choosing a course shows it, and keeps your place in the menu', async ({ page }) => {
	const pie = page.getByRole('link', { name: 'Pie', exact: true });
	await pie.click();
	await expect(pie).toHaveAttribute('aria-current', 'page');
	await expect(page.getByAltText('A slice of apple pie on a plate')).toBeVisible();
});

test('the courses arrive one after another, and every waiter gets there in the end', async ({ page }) => {
	const shown = () =>
		page.locator('.sm-courses li').evaluateAll((all) => all.map((el) => Number(getComputedStyle(el).opacity)));
	await page.getByRole('button', { name: 'Here since 1974' }).click();
	const early = await shown();
	expect(early.at(-1)).toBe(0);
	await expect.poll(shown, { timeout: 8000 }).toEqual([1, 1, 1, 1, 1, 1]);
});

test('less motion: the whole menu is there at once', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.getByRole('button', { name: 'Here since 1974' }).click();
	const opacity = await page.locator('.sm-courses li').last().evaluate((el) => getComputedStyle(el).opacity);
	expect(opacity).toBe('1');
});

test('the kitchen opens from its button, and its drawn icons are hidden from screen readers', async ({ page }) => {
	const kitchen = page.getByRole('navigation', { name: 'Kitchen' });
	await page.getByRole('button', { name: 'Close the kitchen door' }).click();
	await expect(kitchen.getByRole('link')).toHaveCount(0);
	await page.getByRole('button', { name: 'Look in the kitchen' }).click();
	await expect(kitchen.getByRole('link')).toHaveCount(3);
	await expect(kitchen.locator('.menu-icon[aria-hidden="true"] svg')).toHaveCount(3);
});

test('nothing sticks out on a small phone', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	const over = await page.locator('.sm-demo').evaluate((el) => {
		const edge = el.getBoundingClientRect().right;
		return [...el.querySelectorAll('*')].filter((x) => x.getBoundingClientRect().right > edge + 1).map((x) => x.className);
	});
	expect(over).toEqual([]);
});

test('a link shows as soon as the keyboard reaches it, however slow the waiter is', async ({ page }) => {
	await page.getByRole('button', { name: 'Here since 1974' }).click();
	const last = page.locator('.sm-courses li').last();
	const opacity = () => last.evaluate((el) => getComputedStyle(el).opacity);
	expect(await opacity()).toBe('0');
	await last.locator('a').focus();
	expect(await opacity()).toBe('1');
});

test('icons you draw keep your site’s own colours', async ({ page }) => {
	const seen = await page.locator('.sm-kitchen').evaluate((el) => {
		const names = ['--accent', '--accent-2', '--fg', '--hover-bg'];
		for (const name of names) (el as HTMLElement).style.setProperty(name, 'tomato');
		const icon = getComputedStyle(el.querySelector('.menu-icon svg')!);
		return names.map((name) => icon.getPropertyValue(name));
	});
	expect(seen).toEqual(['tomato', 'tomato', 'tomato', 'tomato']);
});
