import { test, expect, type Locator, type Page } from '@playwright/test';

const fileTrigger = (page: Page) => page.getByRole('button', { name: /Quarterly-Report.pdf/ });
const fileMenu = (page: Page) => page.getByRole('menu', { name: 'File actions' });

async function openDemo(page: Page) {
	await page.goto('/contextmenu');
	// This button becomes enabled after Svelte binds the demo trigger.
	await expect(page.getByRole('button', { name: 'Open via Shift+F10' })).toBeEnabled();
}

async function checkInsideViewport(menu: Locator) {
	const bounds = await menu.evaluate((el) => {
		const { left, right, top, bottom } = el.getBoundingClientRect();
		return { left, right: innerWidth - right, top, bottom: innerHeight - bottom };
	});
	for (const margin of Object.values(bounds)) expect(margin).toBeGreaterThanOrEqual(-1);
}

test('native Escape, keyboard navigation and selection preserve focus and semantics', async ({ page }) => {
	await openDemo(page);
	const trigger = fileTrigger(page);
	const menu = fileMenu(page);
	const file = menu.getByRole('menuitem', { name: 'Open' });
	const remove = menu.getByRole('menuitem', { name: 'Move to Trash' });
	await trigger.press('Shift+F10');
	await expect(menu).toBeVisible();
	await expect(file).toBeFocused();
	await expect(menu.getByRole('menuitem', { name: 'Export' })).toBeDisabled();
	await page.keyboard.press('End');
	await expect(remove).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await expect(menu.getByRole('menuitem', { name: 'Share…' })).toBeFocused();
	await page.keyboard.press('Home');
	await expect(file).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
	await expect(trigger).toHaveAttribute('aria-expanded', 'false');
	await expect(trigger).toBeFocused();

	await trigger.press('Shift+F10');
	await expect(file).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(menu).toBeHidden();
	await expect(page.getByRole('button', { name: /Right-click anywhere/ })).toBeFocused();

	await trigger.press('Enter');
	await expect(file).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('Space');
	await expect(menu).toBeHidden();
	await expect(trigger).toBeFocused();
	await expect(page.getByText('Last selected:', { exact: false }).first()).toContainText('rename');
});

test('right-click uses a CSS anchor and stays visible at a viewport corner', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await openDemo(page);
	const trigger = fileTrigger(page);
	const menu = fileMenu(page);
	await trigger.click({ button: 'right' });
	await expect(menu).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
	// Put the trigger beside both viewport edges, regardless of the surrounding demo layout.
	await trigger.evaluate((el) => {
		el.closest('.cp-card')!.setAttribute('style', 'contain:none; overflow:visible');
		Object.assign((el as HTMLElement).style, {
			position: 'fixed', inset: 'auto 16px 16px auto', zIndex: '10000',
			width: '40px', height: '40px', overflow: 'hidden'
		});
	});
	await trigger.click({ button: 'right', position: { x: 30, y: 30 } });
	await expect(menu).toBeVisible();
	await checkInsideViewport(menu);
	const anchorSupport = await page.evaluate(() => CSS.supports('position-try-fallbacks: flip-block') && CSS.supports('top: anchor(bottom)'));
	if (anchorSupport) {
		const a = (await trigger.boundingBox())!;
		const b = (await menu.boundingBox())!;
		expect(b.y + b.height).toBeCloseTo(a.y + 30, 0);
		expect(b.x + b.width).toBeCloseTo(a.x + 30, 0);
	}
	await page.mouse.click(10, 10);
	await expect(menu).toBeHidden();
	await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('a centre right-click at 320px stays on screen when neither side fits', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 760 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await openDemo(page);
	const trigger = fileTrigger(page);
	await trigger.evaluate((el) => {
		el.closest('.cp-card')!.setAttribute('style', 'contain:none; overflow:visible');
		Object.assign((el as HTMLElement).style, {
			position: 'fixed', inset: '360px auto auto 140px', zIndex: '10000',
			width: '40px', height: '40px', overflow: 'hidden'
		});
	});
	await trigger.click({ button: 'right', position: { x: 20, y: 20 } });
	const menu = fileMenu(page);
	await expect(menu).toBeVisible();
	await checkInsideViewport(menu);
	const bounds = await menu.evaluate((el) => {
		const rect = el.getBoundingClientRect();
		return { centre: (rect.left + rect.right) / 2, bottom: innerHeight - rect.bottom };
	});
	expect(bounds.centre).toBeCloseTo(160, 0);
	expect(bounds.bottom).toBeCloseTo(8, 0);
});

test('touch or right-click uses the clipped demo, while a mouse click is left alone', async ({ page, hasTouch }) => {
	await openDemo(page);
	const trigger = page.getByRole('button', { name: 'Right-click here', exact: true });
	const menu = page.getByRole('menu', { name: 'Corner item actions' });
	if (hasTouch) await trigger.tap();
	else {
		await trigger.click();
		await expect(menu).toBeHidden();
		await trigger.click({ button: 'right' });
	}
	await expect(menu).toBeVisible();
	await checkInsideViewport(menu);
	await menu.getByRole('menuitem', { name: 'View details' }).click();
	await expect(menu).toBeHidden();
	await expect(page.getByText('Last selected:', { exact: false }).first()).toContainText('view-details');
});

test('without anchor positioning the native popover is a bottom tray', async ({ page }) => {
	await openDemo(page);
	await page.evaluate(() => {
		// Remove only the component's anchor enhancement, not the popover API.
		function removeAnchorRules(sheet: CSSStyleSheet | CSSGroupingRule) {
			for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
				const rule = sheet.cssRules[i];
				if (rule instanceof CSSSupportsRule && rule.conditionText.includes('anchor(bottom)') && rule.cssText.includes('.ctx-menu')) {
					sheet.deleteRule(i);
				} else if (rule instanceof CSSGroupingRule) removeAnchorRules(rule);
			}
		}
		for (const sheet of document.styleSheets) {
			try { removeAnchorRules(sheet); } catch { /* Cross-origin styles are irrelevant. */ }
		}
	});
	await fileTrigger(page).press('Shift+F10');
	const menu = fileMenu(page);
	await expect(menu).toBeVisible();
	const isPopover = await menu.evaluate((el) => el.matches(':popover-open'));
	expect(isPopover).toBe(true);
	const bottom = await menu.evaluate((el) => innerHeight - el.getBoundingClientRect().bottom);
	expect(bottom).toBeCloseTo(8, 0);
	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
});

test('without popovers the inline menu remains keyboard-accessible and honours themes', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(HTMLElement.prototype, 'togglePopover', { value: undefined });
	});
	await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
	await openDemo(page);
	// A browser without the API would also ignore the popover attribute.
	await page.locator('.ctx-menu').evaluateAll((menus) => menus.forEach((menu) => menu.removeAttribute('popover')));
	const trigger = fileTrigger(page);
	const menu = fileMenu(page);
	await trigger.press('Shift+F10');
	await expect(menu).toBeVisible();
	await expect(menu).toHaveCSS('position', 'static');
	await expect(menu).toHaveCSS('animation-name', 'none');
	await expect(menu.getByRole('menuitem', { name: 'Open' })).toBeFocused();
	await page.locator('html').evaluate((el) => el.setAttribute('data-theme', 'dark'));
	const dark = await menu.evaluate((el) => getComputedStyle(el).backgroundColor);
	await page.locator('html').evaluate((el) => el.setAttribute('data-theme', 'light'));
	await expect(menu).not.toHaveCSS('background-color', dark);
	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
	await expect(trigger).toBeFocused();
});

test('demo rows keep their metadata visible and programmatic activation uses the real trigger', async ({ page }) => {
	await openDemo(page);
	for (const row of await page.locator('.file-row, .trash-row').all()) {
		const fits = await row.evaluate((el) => {
			const { left, right, bottom } = el.getBoundingClientRect();
			const surface = el.closest('.surface')!.getBoundingClientRect();
			const meta = el.querySelector('.file-meta')!.getBoundingClientRect();
			return left >= surface.left && right <= surface.right && meta.right <= right && meta.bottom <= bottom;
		});
		expect(fits).toBe(true);
	}
	const trigger = page.getByRole('button', { name: /keyboard-only.txt/ });
	await expect(trigger).toHaveCount(1);
	await page.getByRole('button', { name: 'Open via Shift+F10' }).click();
	const menu = page.getByRole('menu', { name: 'Programmatic file actions' });
	await expect(menu.getByRole('menuitem', { name: 'Open' })).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(trigger).toBeFocused();
	await trigger.dispatchEvent('click');
	await expect(menu).toBeVisible();
});

test('the menu does not change the colour scheme of a caller’s form controls', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark' });
	await openDemo(page);
	const trigger = fileTrigger(page);
	await trigger.evaluate((el) => {
		const root = el.parentElement!;
		root.parentElement!.style.colorScheme = 'light';
		const input = document.createElement('input');
		input.setAttribute('aria-label', 'Caller’s input');
		el.append(input);
	});
	await expect(page.getByRole('textbox', { name: 'Caller’s input' })).toHaveCSS('color-scheme', 'light');
});

for (const key of ['Enter', 'Space']) {
	test(`holding ${key} opens it once, or chooses once`, async ({ page }) => {
		await openDemo(page);
		// Count what's chosen, as the demo only shows the last one.
		await page.evaluate(() => {
			const chosen: string[] = ((window as unknown as { chosen: string[] }).chosen = []);
			document.addEventListener('click', (event) => {
				const item = (event.target as Element).closest('[role=menuitem]');
				if (item) chosen.push(item.textContent!.trim());
			}, true);
		});
		const chosen = () => page.evaluate(() => (window as unknown as { chosen: string[] }).chosen.length);
		const hold = async (presses: number) => {
			for (let i = 0; i < presses; i++) {
				await page.keyboard.down(key);
				await page.waitForTimeout(40);
			}
			await page.keyboard.up(key);
		};
		// Odd and even, so that opening and shutting can't end up right by luck.
		for (const presses of [4, 5]) {
			await fileTrigger(page).focus();
			await hold(presses);
			await expect(fileMenu(page)).toBeVisible();
			expect(await chosen(), 'nothing chosen by opening').toBe(presses - 4);
			await hold(presses);
			await expect(fileMenu(page)).toBeHidden();
			expect(await chosen(), 'one chosen').toBe(presses - 3);
			await expect(fileTrigger(page)).toBeFocused();
		}
	});
}

test('Escape shuts the menu, and not the dialog it’s in', async ({ page }) => {
	await openDemo(page);
	await page.locator('.ctx-root').first().evaluate((el) => {
		const dialog = document.createElement('dialog');
		el.replaceWith(dialog);
		dialog.append(el);
		dialog.id = 'around';
		dialog.showModal();
	});
	const around = page.locator('#around');
	const opener = around.locator('.ctx-trigger').first();
	await opener.focus();
	await page.keyboard.press('Enter');
	await expect(around.locator('[role=menu]')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(around.locator('[role=menu]')).toBeHidden();
	await expect(around).toBeVisible();
	await expect(opener).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(around).toBeHidden();
});
