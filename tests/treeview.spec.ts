import { test, expect } from '@playwright/test';

test.beforeEach(async ({page}) => {
	await page.goto('/treeview', { waitUntil: 'networkidle' });
});

test('treeview keeps a single Tab stop and announces ticks independently of expansion', async ({page}) => {
	const tree = page.getByRole('tree', { name: 'Holiday packing list' });
	const need = tree.getByRole('treeitem', { name: 'Things we’ll need' });
	const dad = tree.getByRole('treeitem', { name: 'Things Dad insists on' });
	await expect(need).toHaveAttribute('aria-checked', 'mixed');
	await expect(dad).toHaveAttribute('aria-checked', 'true');
	await need.focus();
	await page.keyboard.press('ArrowLeft');
	await expect(need).toHaveAttribute('aria-expanded', 'false');
	await expect(need).toHaveAttribute('aria-checked', 'mixed');
	await page.keyboard.press('Space');
	await expect(need).toHaveAttribute('aria-checked', 'true');
	await expect(page.locator('.counts')).toContainText('6 of 6');
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowRight');
	await expect(tree.getByRole('treeitem', { name: 'Passports' })).toBeFocused();
	await page.keyboard.press('t');
	await expect(tree.getByRole('treeitem', { name: 'Tickets' })).toBeFocused();
	await page.keyboard.press('End');
	await expect(dad).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.locator('.counts')).toContainText('0 of 19');
	await expect(tree.locator('[tabindex="0"]')).toHaveCount(1);
});

test('treeview at 320px fits five levels with double text and distinct tap targets', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 720 });
	await page.evaluate(() => document.documentElement.style.fontSize = '200%');
	const tree = page.getByRole('tree', { name: 'Holiday packing list' });
	for (const name of ['Things Dad insists on', 'Toolbox', 'Biscuit tin', 'Tiny envelope']) {
		const row = tree.getByRole('treeitem', { name, exact: true });
		const arrow = row.locator('.arrow');
		const box = (await arrow.boundingBox())!;
		expect(box.width).toBeGreaterThanOrEqual(44);
		expect(box.height).toBeGreaterThanOrEqual(44);
		if (test.info().project.use.hasTouch) await arrow.tap();
		else await arrow.click();
		await expect(row).toHaveAttribute('aria-expanded', 'true');
		await expect(row).toHaveAttribute('aria-checked', 'true');
	}
	const leaf = tree.getByRole('treeitem', { name: 'Spare key to the toolbox' });
	await expect(leaf).toHaveAttribute('aria-level', '5');
	await expect(leaf).toHaveAttribute('aria-posinset', '1');
	await expect(leaf).toHaveAttribute('aria-setsize', '1');
	await leaf.locator('.tree-label').click();
	await expect(tree.getByRole('treeitem', { name: 'Things Dad insists on' })).toHaveAttribute('aria-checked', 'mixed');
	expect(await tree.evaluate(el => [el.scrollWidth <= el.clientWidth, el.getBoundingClientRect().right <= innerWidth,
		...Array.from(el.children, row => row.scrollWidth <= row.clientWidth && row.clientHeight >= 44)].every(Boolean))).toBe(true);
});
