import { expect, test, type Page } from '@playwright/test';

const sauce = (page: Page) => page.getByRole('combobox', { name: 'Sauce' });
const toppings = (page: Page) => page.getByRole('combobox', { name: 'Toppings' });
const list = (page: Page) => page.getByRole('listbox');
const chosen = (page: Page) => page.locator('.combobox .choice').evaluateAll((all) => all.map((one) => one.firstChild!.textContent!.trim()));

/** The words in the row that screen readers are told about. It has to be the coloured one too. */
const current = (page: Page) =>
	page.evaluate(() => {
		const id = document.activeElement?.getAttribute('aria-activedescendant');
		const row = id ? document.getElementById(id) : null;
		const coloured = [...document.querySelectorAll('.combobox .active')];
		return coloured.length === (row ? 1 : 0) && (coloured[0] ?? null) === row ? (row?.textContent?.trim() ?? '') : 'two different rows';
	});

test.beforeEach(async ({ page }) => {
	await page.goto('/combobox', { waitUntil: 'networkidle' });
});

test('one choice, from the keyboard alone', async ({ page }) => {
	await page.locator('label', { hasText: 'Sauce' }).click(); // The label works too.
	await expect(sauce(page)).toBeFocused();
	await expect.poll(() => current(page)).toBe('Tomato');
	for (const [key, row] of [
		['ArrowDown', 'Garlic cream'],
		['ArrowUp', 'Tomato'],
		['ArrowUp', 'Chocolate'],
		['ArrowDown', 'Tomato'],
		['ArrowDown', 'Garlic cream']
	]) {
		await page.keyboard.press(key);
		await expect.poll(() => current(page), key).toBe(row);
	}
	await page.keyboard.press('Enter');
	await expect(sauce(page)).toHaveValue('Garlic cream');
	await expect(sauce(page)).toBeFocused();
	await expect(list(page)).toHaveCount(0);
	// Typing straight away starts a new search.
	await page.keyboard.type('choc');
	await expect.poll(() => current(page)).toBe('Chocolate');
	await page.keyboard.press('Enter');
	await expect(page.getByText('So this is pudding?')).toBeVisible();
});

test('several choices, and Backspace takes the last one away', async ({ page }) => {
	await toppings(page).click();
	await page.keyboard.type('pine');
	await page.keyboard.press('Enter');
	expect(await chosen(page)).toEqual(['Mushrooms, probably', 'Basil', 'Pineapple']);
	await expect(page.getByText('The chef has gone for a little walk.')).toBeVisible();
	await page.getByRole('option', { name: 'Olives' }).click();
	expect(await chosen(page)).toHaveLength(4);
	await page.keyboard.type('x');
	await page.keyboard.press('Backspace'); // This one only takes the x.
	expect(await chosen(page)).toHaveLength(4);
	await page.keyboard.press('Backspace');
	expect(await chosen(page)).toEqual(['Mushrooms, probably', 'Basil', 'Pineapple']);
	await page.getByRole('button', { name: 'Remove Basil' }).click();
	expect(await chosen(page)).toEqual(['Mushrooms, probably', 'Pineapple']);
	await expect(toppings(page)).toBeFocused();
	await page.keyboard.press('Escape'); // The list can cover the button.
	await page.getByRole('button', { name: 'Order it' }).click();
	await expect(page.getByText('with their eyes shut')).toBeVisible();
});

test('Backspace in an empty box takes one choice away too', async ({ page }) => {
	await sauce(page).click();
	await page.keyboard.type('p');
	await page.keyboard.press('Backspace'); // This one only takes the p.
	await expect(sauce(page)).toHaveAttribute('placeholder', 'Tomato');
	await page.keyboard.press('Backspace');
	await expect(sauce(page)).toHaveAttribute('placeholder', 'Search…');
	await page.keyboard.press('Tab');
	await expect(sauce(page)).toHaveValue('');
	await expect(page.getByText('No sauce.')).toBeVisible();

	// Holding the key down to clear what you typed doesn't take your choices as well.
	await toppings(page).click();
	await page.keyboard.type('x');
	for (let i = 0; i < 4; i++) await page.keyboard.down('Backspace');
	await page.keyboard.up('Backspace');
	expect(await chosen(page)).toHaveLength(2);
});

test('when nothing matches, screen readers are pointed at the message', async ({ page }) => {
	await toppings(page).click();
	await page.keyboard.type('zzz');
	await expect(page.getByText('Try the place next door.')).toBeVisible();
	const said = await toppings(page).evaluate((el) => document.getElementById(el.getAttribute('aria-activedescendant')!)?.textContent);
	expect(said).toContain('Try the place next door.');
	await page.keyboard.press('Enter');
	expect(await chosen(page)).toHaveLength(2);
});

test('Escape and leaving both close it, and change nothing', async ({ page }) => {
	await sauce(page).click();
	await page.keyboard.type('pes');
	await page.keyboard.press('Escape');
	await expect(list(page)).toHaveCount(0);
	await expect(sauce(page)).toHaveValue('Tomato');
	await sauce(page).click();
	await expect(list(page)).toBeVisible();
	await page.keyboard.type('zzz');
	await page.keyboard.press('Enter');
	await page.keyboard.press('Tab');
	await expect(sauce(page)).toHaveValue('Tomato');
	await expect(sauce(page)).toHaveAttribute('aria-expanded', 'false');
});

test('Home and End are left to the text box', async ({ page }) => {
	await toppings(page).click();
	await page.keyboard.type('o');
	await page.keyboard.type('n');
	const row = await current(page);
	// Macs give these keys a different job in a text box, so just check that we leave them alone.
	const left = await toppings(page).evaluate((el) => ['Home', 'End'].map((key) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))));
	expect(left).toEqual([true, true]);
	expect(await current(page)).toBe(row);
});

test('there is only ever one coloured row, and a still mouse never moves it', async ({ page }) => {
	await toppings(page).click();
	await list(page).evaluate((el) => (el.style.maxHeight = '120px'));
	const box = (await page.getByRole('option', { name: 'Olives' }).boundingBox())!;
	const [x, y] = [Math.round(box.x), Math.round(box.y)];
	await page.mouse.move(x + 20, y + 5);
	await page.mouse.move(x + 40, y + 10);
	await expect.poll(() => current(page)).toBe('Olives');
	// The keyboard scrolls the list, so other rows slide under the mouse.
	for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowDown');
	await expect.poll(() => current(page)).toBe('Egg');
	// Some browsers say the mouse moved when that happens. Send what they send, from the same place.
	await page.getByRole('option', { name: 'Bacon' }).dispatchEvent('pointermove', { clientX: x + 40, clientY: y + 10 });
	expect(await current(page)).toBe('Egg');
	await expect(page.locator('.combobox .active')).toBeInViewport({ ratio: 0.9 });
});

test('while someone writes in Japanese, the keys are left alone', async ({ page }) => {
	await sauce(page).click();
	const left = await sauce(page).evaluate((el) =>
		['ArrowDown', 'Enter', 'Escape'].map((key) => el.dispatchEvent(new KeyboardEvent('keydown', { key, isComposing: true, bubbles: true, cancelable: true })))
	);
	expect(left).toEqual([true, true, true]);
	await expect(list(page)).toBeVisible();
	expect(await current(page)).toBe('Tomato');
});

test('putting a finger on a row to scroll the list does not choose it', async ({ page }) => {
	await sauce(page).click();
	await page.getByRole('option', { name: 'Pesto' }).dispatchEvent('pointerdown');
	await expect(list(page)).toBeVisible();
	await page.locator('h1').first().click();
	await expect(list(page)).toHaveCount(0);
	await expect(sauce(page)).toHaveValue('Tomato');
});

test('the list opens upwards when there is no room below', async ({ page }) => {
	const field = page.locator('.combobox .field').first();
	await field.evaluate((el) => {
		const room = document.createElement('div');
		room.style.height = '100vh';
		document.body.prepend(room);
		scrollBy({ top: el.getBoundingClientRect().bottom - innerHeight + 12, behavior: 'instant' });
	});
	await sauce(page).click();
	const above = (await list(page).boundingBox())!;
	const box = (await field.boundingBox())!;
	expect(above.y).toBeGreaterThanOrEqual(0);
	expect(above.y + above.height).toBeLessThanOrEqual(box.y);
	expect(Math.abs(above.width - box.width)).toBeLessThan(2);
});

test('it fits a small phone with doubled text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	await page.addStyleTag({ content: 'html { font-size: 200% }' });
	await toppings(page).click();
	await expect(list(page)).toBeInViewport();
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	for (const part of await page.locator('.combobox .field, .combobox .choice').all()) {
		expect(await part.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
	}
});

/** What the order form would send. */
const sent = (page: Page) => page.locator('form.order').evaluate((form: HTMLFormElement) => [...new FormData(form)].map((pair) => pair.join(' ')));

test('a form sends the choice, and each of several, but none that are turned off', async ({ page }) => {
	expect(await sent(page)).toEqual(['sauce #c8321f', 'topping mushrooms', 'topping basil']);
	await sauce(page).focus();
	await page.keyboard.press('Backspace');
	expect(await sent(page)).toEqual(['topping mushrooms', 'topping basil']);
	await page.locator('form.order').evaluate((form) => {
		const off = document.createElement('fieldset');
		off.disabled = true;
		off.append(...form.childNodes);
		form.append(off);
	});
	expect(await sent(page)).toEqual([]);
});

test('Start again puts the choices back, on the page and in the box', async ({ page }) => {
	await sauce(page).fill('pesto');
	await page.keyboard.press('Enter');
	await toppings(page).fill('banana');
	await page.keyboard.press('Enter');
	expect(await sent(page)).toEqual(['sauce #6f9a37', 'topping mushrooms', 'topping basil', 'topping banana']);
	await page.keyboard.press('Escape'); // The open list can cover the button.
	// Once from the button, and once from code with a word half typed.
	await page.getByRole('button', { name: 'Start again' }).click();
	for (const go of ['button', 'code']) {
		await page.waitForTimeout(100); // The browser puts its own boxes back after it says so.
		expect(await sent(page), go).toEqual(['sauce #c8321f', 'topping mushrooms', 'topping basil']);
		await expect(sauce(page), go).toHaveValue('Tomato');
		await expect(toppings(page), go).toHaveValue('');
		if (go === 'code') break;
		await sauce(page).fill('choc');
		await page.locator('form.order').evaluate((form: HTMLFormElement) => form.reset());
	}
	await expect(list(page)).toHaveCount(0);
});

test('a reset that somebody cancels changes nothing', async ({ page }) => {
	await sauce(page).fill('pesto');
	await page.keyboard.press('Enter');
	await page.locator('form.order').evaluate((form) => form.addEventListener('reset', (event) => event.preventDefault()));
	await page.getByRole('button', { name: 'Start again' }).click();
	await page.waitForTimeout(100);
	await expect(sauce(page)).toHaveValue('Pesto');
	expect((await sent(page))[0]).toBe('sauce #6f9a37');
});

test('holding Enter too long chooses once, and does not send the form', async ({ page }) => {
	const status = page.locator('form.order [role=status]');
	await sauce(page).fill('pesto');
	for (let i = 0; i < 4; i++) await page.keyboard.down('Enter'); // After the first, these count as holding it.
	await page.keyboard.up('Enter');
	await expect(sauce(page)).toHaveValue('Pesto');
	await expect(status).not.toContainText('on its way');

	await toppings(page).click();
	await page.keyboard.press('ArrowDown');
	for (let i = 0; i < 4; i++) await page.keyboard.down('Enter');
	await page.keyboard.up('Enter');
	expect(await chosen(page)).toHaveLength(3);
});

test('you can see which row you are on in high contrast', async ({ page, browserName }) => {
	test.skip(browserName === 'webkit', 'Safari has no high-contrast mode');
	await page.emulateMedia({ forcedColors: 'active' });
	await sauce(page).click();
	const line = (row: string) => page.locator(row).first().evaluate((el) => getComputedStyle(el).outlineStyle + getComputedStyle(el).outlineColor);
	expect(await line('.combobox li.active')).toMatch(/^solidrgb\(/);
	expect(await line('.combobox li:not(.active)')).toMatch(/^none/);
});

test('fingers get 44px to take a choice away, and they never overlap', async ({ page, isMobile }) => {
	test.skip(!isMobile, 'a mouse needs less');
	for (const topping of ['olives', 'chillies', 'red']) {
		await toppings(page).fill(topping);
		await page.keyboard.press('Enter');
	}
	const boxes = await page.locator('.combobox .choice button').evaluateAll((all) => all.map((one) => one.getBoundingClientRect().toJSON()));
	expect(boxes).toHaveLength(5);
	boxes.forEach((a, i) => {
		expect(Math.min(a.width, a.height)).toBeGreaterThanOrEqual(44);
		for (const b of boxes.slice(i + 1)) expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true);
	});
});

test('Enter does nothing while the words match nothing, and an empty box still sends the form', async ({ page }) => {
	const status = page.locator('form.order [role=status]');
	await toppings(page).fill('pinapple');
	await page.keyboard.press('Enter');
	await page.waitForTimeout(100);
	await expect(status).not.toContainText('on its way');
	await expect(toppings(page)).toHaveValue('pinapple');
	await toppings(page).fill('');
	await page.keyboard.press('Escape');
	await page.keyboard.press('Enter');
	await expect(status).toContainText('on its way');
});
