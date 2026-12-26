import { test, expect, type Page } from '@playwright/test';

const bell = (page: Page) => page.getByRole('button', { name: /^Notifications,/ });
const inbox = (page: Page) => page.getByRole('region', { name: 'Notifications' });

// Browsers round scroll offsets, but row bounds can still land on fractional pixels.
const SCROLL_ROUNDING = 0.5;

const reset = (page: Page) => page.getByRole('button', { name: 'Reset demo' });

async function openDemo(page: Page) {
	await page.goto('/notificationcentre');
	await expect(reset(page)).toBeEnabled();
}

async function openInbox(page: Page) {
	await openDemo(page);
	await bell(page).click();
	await expect(bell(page)).toHaveAttribute('aria-expanded', 'true');
	await expect(inbox(page)).toBeVisible();
}

test('keyboard can reach every inbox action and Escape returns to the bell', async ({ page, browserName }) => {
	await openDemo(page);
	const panel = inbox(page);
	const first = panel.getByRole('button', { name: /^Dad · Tea/ });
	const last = panel.getByRole('button', { name: /^Mum · Packing/ });
	await bell(page).press('Enter');
	await expect(first).toBeFocused();
	await expect(first).toHaveAccessibleName(/unread.*kettle.*\d{1,2}:\d{2}/i);
	await page.keyboard.press('End');
	await expect(last).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await expect(first).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await expect(last).toBeFocused();
	await page.keyboard.press('End');
	await page.keyboard.press('Home');
	await expect(first).toBeFocused();
	await expect.poll(() => first.evaluate((el) => {
		const head = el.closest('.nc-panel')!.querySelector('.nc-head')!;
		return el.getBoundingClientRect().top - head.getBoundingClientRect().bottom;
	})).toBeGreaterThan(-SCROLL_ROUNDING);
	const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
	await page.keyboard.press(`Shift+${tab}`);
	await expect(panel.getByRole('button', { name: 'Mark all as read' })).toBeFocused();
	await page.keyboard.press(tab);
	await expect(first).toBeFocused();
	await page.keyboard.press(tab);
	await expect(panel.getByRole('button', { name: /^Dismiss Dad · Tea/ })).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(panel.getByRole('button', { name: /^Mum · Still waiting/ })).toBeFocused();
	await expect(bell(page)).toHaveAccessibleName('Notifications, 1 unread');
	await page.keyboard.press('Escape');
	await expect(panel).toBeHidden();
	await expect(bell(page)).toBeFocused();
	await expect(bell(page)).toHaveAttribute('aria-expanded', 'false');
});

test('the first End and Home scroll the list without moving the header', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await openDemo(page);
	await page.addStyleTag({ content: '.nc-panel { max-height: 240px; }' });
	const panel = inbox(page);
	const first = panel.getByRole('button', { name: /^Dad · Tea/ });
	const last = panel.getByRole('button', { name: /^Mum · Packing/ });
	const scrollPosition = () => panel.evaluate((el) => {
		const head = el.querySelector('.nc-head')!;
		const list = el.querySelector('.nc-scroll')!;
		return { headerTop: head.getBoundingClientRect().top, panelTop: el.scrollTop, listTop: list.scrollTop };
	});
	await bell(page).press('Enter');
	await expect(first).toBeFocused();
	const start = await scrollPosition();
	await page.keyboard.press('End');
	await expect(last).toBeFocused();
	const end = await scrollPosition();
	expect(end.headerTop).toBe(start.headerTop);
	expect(end.panelTop).toBe(0);
	expect(end.listTop).toBeGreaterThan(start.listTop);
	await page.keyboard.press('Home');
	await expect(first).toBeFocused();
	const gap = await first.evaluate((el) => {
		const head = el.closest('.nc-panel')!.querySelector('.nc-head')!;
		return el.getBoundingClientRect().top - head.getBoundingClientRect().bottom;
	});
	expect(gap).toBeGreaterThan(-SCROLL_ROUNDING);
});

test('inbox changes update the bound list, and outside activation dismisses it', async ({ page }) => {
	await openInbox(page);
	const panel = inbox(page);
	await panel.getByRole('button', { name: /^Dad · Tea/ }).click();
	await expect(page.locator('.ncd-state')).toContainText('Unread: 1 · Total: 4');
	await panel.getByRole('button', { name: 'Mark all as read' }).click();
	await expect(bell(page)).toHaveAccessibleName('Notifications, no unread');
	await expect(panel.getByRole('button', { name: 'Mark all as read' })).toBeDisabled();
	await page.mouse.click(10, 10);
	await expect(panel).toBeHidden();
	await reset(page).click();
	await expect(bell(page)).toHaveAccessibleName('Notifications, 2 unread');
	await expect(bell(page)).toHaveAttribute('aria-expanded', 'false');
});

test('tap or click opens an actionable inbox outside a clipped parent', async ({ page, hasTouch }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await openDemo(page);
	const trigger = page.getByRole('button', { name: /^Feed,/ });
	await expect(trigger).toHaveAccessibleName('Feed, 2 unread');
	if (hasTouch) await trigger.tap();
	else await trigger.click();
	const panel = page.getByRole('region', { name: 'Feed' });
	await expect(trigger).toHaveAttribute('aria-expanded', 'true');
	await expect(panel).toBeVisible();
	await expect(panel).toHaveCSS('animation-name', 'none');
	const bounds = await panel.evaluate((element) => {
		const { left, top, right, bottom } = element.getBoundingClientRect();
		return { left, top, right, bottom, viewportWidth: innerWidth, viewportHeight: innerHeight, fits: left >= -1 && top >= -1 && right <= innerWidth + 1 && bottom <= innerHeight + 1,
			native: element.matches(':popover-open'), tries: getComputedStyle(element).getPropertyValue('position-try-fallbacks'),
			anchors: CSS.supports('top: anchor(bottom)') && CSS.supports('position-try-fallbacks: flip-block') };
	});
	expect(bounds.fits, JSON.stringify(bounds)).toBe(true);
	expect(bounds.native).toBe(true);
	if (bounds.anchors) expect(bounds.tries).toContain('flip-block');
	await expect(panel.getByRole('button', { name: /^Dismiss/ })).toHaveCount(0);
	await panel.getByRole('button', { name: 'Mark all as read' }).click();
	await expect(trigger).toHaveAccessibleName('Feed, no unread');
});

test('popover-only browsers get a bottom tray and explicit themes still apply', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
	await openDemo(page);
	await page.evaluate(() => {
		function removeAnchors(sheet: CSSStyleSheet | CSSGroupingRule) {
			for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
				const rule = sheet.cssRules[i];
				if (rule instanceof CSSSupportsRule && rule.conditionText.includes('anchor(bottom)') && rule.cssText.includes('tfe-nc-tray')) {
					sheet.deleteRule(i);
				} else if (rule instanceof CSSGroupingRule) removeAnchors(rule);
			}
		}
		for (const sheet of document.styleSheets) {
			try { removeAnchors(sheet); } catch { /* Cross-origin styles are irrelevant. */ }
		}
	});
	await bell(page).click();
	const panel = inbox(page);
	await expect(panel).toBeVisible();
	const bottom = await panel.evaluate((el) => innerHeight - el.getBoundingClientRect().bottom);
	expect(bottom).toBeCloseTo(8, 0);
	await page.locator('html').evaluate((el) => el.setAttribute('data-theme', 'dark'));
	const dark = await panel.evaluate((el) => getComputedStyle(el).backgroundColor);
	await page.locator('html').evaluate((el) => el.setAttribute('data-theme', 'light'));
	await expect(panel).not.toHaveCSS('background-color', dark);
	await page.keyboard.press('Escape');
	await expect(panel).toBeHidden();
});

test('the native tray keeps the read action in reach with enlarged text', async ({ page }) => {
	await openDemo(page);
	await page.addStyleTag({ content: 'html { font-size: 150% !important }' });
	await bell(page).click();
	await expect(bell(page)).toHaveAttribute('aria-expanded', 'true');
	const panel = inbox(page);
	await expect(panel).toBeVisible();
	await expect(panel.getByRole('button', { name: /^Dad · Tea/ })).toBeFocused();
	const markAll = panel.getByRole('button', { name: 'Mark all as read' });
	const fits = await markAll.evaluate((el) => {
		const header = el.parentElement!;
		const range = document.createRange();
		range.selectNodeContents(el);
		const text = range.getBoundingClientRect();
		const head = header.getBoundingClientRect();
		return text.width > 0 && text.left >= head.left && text.right <= head.right &&
			header.scrollWidth <= header.clientWidth && document.documentElement.scrollWidth <= innerWidth;
	});
	expect(fits).toBe(true);
	await page.keyboard.press('Escape');
	await expect(panel).toBeHidden();
	await expect(bell(page)).toBeFocused();
});

test('native headings and lists expose counts, and repeated dismissal preserves keyboard focus', async ({ page, browserName }) => {
	await openDemo(page);
	const trigger = bell(page);
	await trigger.press('Enter');
	const panel = inbox(page);
	await expect(panel.getByRole('heading', { name: 'Today', level: 3 })).toBeVisible();
	await expect(panel.getByRole('heading', { name: 'Earlier', level: 3 })).toBeVisible();
	await expect(panel.getByRole('list', { name: 'Today' }).getByRole('listitem')).toHaveCount(2);
	await expect(panel.getByRole('list', { name: 'Earlier' }).getByRole('listitem')).toHaveCount(2);
	const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
	for (const name of ['Dad · Tea', 'Mum · Still waiting', 'Dad · Weather', 'Mum · Packing']) {
		await expect(panel.getByRole('button', { name: new RegExp(`^${name}`) })).toBeFocused();
		await page.keyboard.press(tab);
		await expect(panel.getByRole('button', { name: new RegExp(`^Dismiss ${name}`) })).toBeFocused();
		await page.keyboard.press('Enter');
	}
	await expect(panel).toBeFocused();
	await expect(panel.locator('p.nc-empty')).toHaveText("You're all caught up");
	await expect(panel.getByRole('list')).toHaveCount(0);
	await page.keyboard.press('Escape');
	await expect(trigger).toBeFocused();
});

test('the far-left bell and dismiss actions have usable touch targets', async ({ page, hasTouch }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await openDemo(page);
	const trigger = bell(page);
	await trigger.evaluate((el) => {
		Object.assign(el.closest<HTMLElement>('.cp-card')!.style, { contain: 'none', overflow: 'visible' });
		Object.assign(el.parentElement!.style, { position: 'fixed', top: '24px', left: '0px', zIndex: '10000' });
	});
	const bellBounds = (await trigger.boundingBox())!;
	expect(bellBounds.x).toBeCloseTo(0, 0);
	expect(bellBounds.width).toBeGreaterThanOrEqual(44);
	expect(bellBounds.height).toBeGreaterThanOrEqual(44);
	if (hasTouch) await trigger.tap();
	else await trigger.click();
	await expect(trigger).toHaveAttribute('aria-expanded', 'true');
	const panel = inbox(page);
	const panelBounds = await panel.evaluate((el) => {
		const { left, top, right, bottom } = el.getBoundingClientRect();
		return { left, top, right: innerWidth - right, bottom: innerHeight - bottom };
	});
	for (const margin of Object.values(panelBounds)) expect(margin).toBeGreaterThanOrEqual(-1);
	const dismiss = panel.getByRole('button', { name: /^Dismiss Dad · Tea/ });
	const dismissBounds = (await dismiss.boundingBox())!;
	expect(dismissBounds.width).toBeGreaterThanOrEqual(44);
	expect(dismissBounds.height).toBeGreaterThanOrEqual(44);
	if (hasTouch) await dismiss.tap();
	else await dismiss.click();
	await expect(dismiss).toHaveCount(0);
	await expect(trigger).toHaveAccessibleName('Notifications, 1 unread');
});

test('the full message wraps and opening the inbox leaves it unread', async ({ page }) => {
	await openInbox(page);
	const text = inbox(page).locator('.nc-item-text').nth(1);
	await expect(text).toContainText('spare key to the toolbox?');
	expect(await text.evaluate(el => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
	await expect(bell(page)).toHaveAccessibleName('Notifications, 2 unread');
});

test('a new reply waits without moving the current message', async ({ page }) => {
	await openDemo(page);
	await page.getByRole('button', { name: 'Ask Dad' }).click();
	await bell(page).click();
	const panel = inbox(page);
	const first = panel.getByRole('button', { name: /^Dad · Tea/ });
	await expect(first).toBeFocused();
	const before = (await first.boundingBox())!;
	const show = panel.getByRole('button', { name: 'Show 1 new' });
	await expect(show).toBeVisible({ timeout: 8000 });
	await expect(first).toBeFocused();
	expect((await first.boundingBox())!.y).toBeCloseTo(before.y, 0);
	await expect(bell(page)).toHaveAccessibleName('Notifications, 3 unread');
	await show.click();
	await expect(panel.getByRole('button', { name: /^Dad · Update/ })).toBeFocused();
});

test('holding Enter on the bell opens it, and leaves the first message unread', async ({ page }) => {
	await openDemo(page);
	const first = inbox(page).getByRole('button', { name: /^Dad · Tea/ });
	const hold = async (presses: number) => {
		for (let i = 0; i < presses; i++) {
			await page.keyboard.down('Enter'); // After the first, these count as holding it.
			await page.waitForTimeout(80);
		}
		await page.keyboard.up('Enter');
	};
	await bell(page).focus();
	await hold(6);
	await expect(first).toBeFocused();
	await expect(first).toHaveAccessibleName(/unread/);
	await hold(6);
	await expect(first).not.toHaveAccessibleName(/unread/);
});

test('Escape shuts the list, and not the dialog it’s in', async ({ page }) => {
	await openDemo(page);
	await page.locator('.nc').first().evaluate((el) => {
		const dialog = document.createElement('dialog');
		el.replaceWith(dialog);
		dialog.append(el);
		dialog.id = 'around';
		dialog.showModal();
	});
	const around = page.locator('#around');
	const opener = around.locator('.nc-trigger').first();
	await opener.focus();
	await page.keyboard.press('Enter');
	await expect(around.locator('.nc-panel')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(around.locator('.nc-panel')).toBeHidden();
	await expect(around).toBeVisible();
	await expect(opener).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(around).toBeHidden();
});

test('Escape shuts only the list, even when the keyboard has moved on to the next box', async ({ page }) => {
	await openDemo(page);
	await page.locator('.nc').first().evaluate((el) => {
		const dialog = document.createElement('dialog');
		el.replaceWith(dialog);
		const letter = document.createElement('textarea');
		dialog.append(el, letter);
		dialog.id = 'around';
		dialog.showModal();
	});
	const around = page.locator('#around');
	for (const place of ['textarea', '.nc-trigger']) {
		await around.locator('.nc-trigger').focus();
		await page.keyboard.press('Enter');
		await expect(around.locator('.nc-panel')).toBeVisible();
		await around.locator(place).focus();
		await page.keyboard.press('Escape');
		await expect(around.locator('.nc-panel')).toBeHidden();
		await expect(around).toBeVisible();
		await expect(around.locator(place)).toBeFocused();
	}
});

test('Escape goes to whatever opens on top of the list', async ({ page }) => {
	await openInbox(page);
	await page.keyboard.press('ControlOrMeta+k');
	const search = page.locator('dialog.commandk[open]');
	await expect(search).toHaveCount(1);
	await page.keyboard.press('Escape');
	await expect(search).toHaveCount(0);
});
