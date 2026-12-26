import { expect, test, type Locator, type Page } from '@playwright/test';

const box = (page: Page, id: string) => page.locator(`.flow-chart [data-name="${id}"]`);
const tool = (page: Page, name: string) => page.locator('.tools').getByRole('button', { name });
const paper = (page: Page) => page.locator('.paper');

const open = async (page: Page) => {
	await page.goto('/flowchart', { waitUntil: 'networkidle' });
	await page.locator('.flow-chart').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
};
const middle = async (at: Locator) => {
	const { x, y, width, height } = (await at.boundingBox())!;
	return { x: x + width / 2, y: y + height / 2 };
};
/** Where a box is on the paper. */
const place = (at: Locator) => at.evaluate((el) => [parseFloat(el.closest('li')!.style.left), parseFloat(el.closest('li')!.style.top)]);
const dragBy = async (page: Page, at: Locator, across: number, down: number) => {
	const { x, y } = await middle(at);
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x + across, y + down, { steps: 8 });
	await page.mouse.up();
};

test('dragging moves a box, its arrows follow, and one undo puts it back', async ({ page }) => {
	await open(page);
	const pour = box(page, 'pour'); // In the middle, so nothing covers it on a small phone.
	const line = page.locator('.paper > svg path').nth(4); // From "pour" to "biscuit".
	const before = await line.getAttribute('d');
	await dragBy(page, pour, -80, 24);
	expect(await place(pour)).toEqual([152, 328]);
	expect(await line.getAttribute('d')).toMatch(/^M152 328Q/);
	await tool(page, 'Undo').click();
	expect(await place(pour)).toEqual([232, 304]);
	expect(await line.getAttribute('d')).toBe(before);
	await expect(tool(page, 'Undo')).toBeDisabled();
});

test('a box cannot go past the top or left', async ({ page }) => {
	await open(page);
	await dragBy(page, box(page, 'argue'), -300, -300);
	const edge = (await paper(page).boundingBox())!;
	const moved = (await box(page, 'argue').boundingBox())!;
	expect(moved.x).toBeGreaterThanOrEqual(edge.x);
	expect(moved.y).toBeGreaterThanOrEqual(edge.y);
});

test('a finger on a box drags it, and anywhere else scrolls', async ({ page }) => {
	await open(page);
	await expect(box(page, 'kettle')).toHaveCSS('touch-action', 'none');
	await expect(paper(page)).toHaveCSS('touch-action', 'auto');
});

test('the arrow keys move a box, and holding one down is a single undo', async ({ page }) => {
	await open(page);
	await box(page, 'kettle').focus();
	await page.keyboard.down('ArrowDown');
	for (let i = 0; i < 4; i++) await page.keyboard.down('ArrowDown'); // Playwright sends these as repeats.
	await page.keyboard.up('ArrowDown');
	expect(await place(box(page, 'kettle'))).toEqual([232, 104]);
	await page.keyboard.press('ControlOrMeta+z');
	expect(await place(box(page, 'kettle'))).toEqual([232, 64]);
	await expect(box(page, 'kettle')).toBeFocused();
});

test('typing: Enter starts and finishes, and undo while typing only undoes typing', async ({ page }) => {
	await open(page);
	await box(page, 'kettle').focus();
	await page.keyboard.press('Enter');
	const words = page.locator('.paper textarea');
	await expect(words).toBeFocused();
	await page.keyboard.type('Fill it');
	await page.keyboard.press('ControlOrMeta+z');
	await expect(words).toBeVisible(); // Still typing, and the chart hasn't changed.
	await words.fill('Fill the kettle');
	await page.keyboard.press('Enter');
	await expect(box(page, 'kettle')).toContainText('Fill the kettle');
	await expect(box(page, 'kettle')).toBeFocused();
	await page.keyboard.press('ControlOrMeta+z');
	await expect(box(page, 'kettle')).toContainText('Boil the kettle');
});

test('the Enter that accepts a Japanese word does not finish the box', async ({ page }) => {
	await open(page);
	await box(page, 'kettle').dblclick();
	const words = page.locator('.paper textarea');
	await words.fill('お茶');
	await words.evaluate((el) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true })));
	await words.evaluate((el) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true, cancelable: true })));
	await expect(words).toBeVisible();
	await page.keyboard.press('Enter');
	await expect(box(page, 'kettle')).toContainText('お茶');
});

test('clicking on empty paper keeps what was typed', async ({ page }) => {
	await open(page);
	await box(page, 'kettle').dblclick();
	await page.locator('.paper textarea').fill('Find the kettle');
	await paper(page).click({ position: { x: 20, y: 40 } });
	await expect(box(page, 'kettle')).toContainText('Find the kettle');
});

test('dragging the dot joins two boxes, and the arrow can have words', async ({ page }) => {
	await open(page);
	await box(page, 'pour').focus();
	const dot = await middle(page.locator('[data-box="pour"] .dot'));
	const to = await middle(box(page, 'enjoy'));
	await page.mouse.move(dot.x, dot.y);
	await page.mouse.down();
	await page.mouse.move(to.x, to.y, { steps: 6 });
	await page.mouse.up();
	const arrow = box(page, 'pour→enjoy');
	await expect(arrow).toBeFocused();
	await page.keyboard.press('Enter');
	await page.keyboard.type('no biscuits');
	await page.keyboard.press('Enter');
	await expect(arrow).toHaveAccessibleName('Arrow from Pour the water, then the milk to Lovely cup of tea: no biscuits');
});

test('dropping an arrow on empty paper makes a new box, already joined, in one undo', async ({ page }) => {
	await open(page);
	const boxes = await page.locator('[data-box]').count();
	await box(page, 'enjoy').focus();
	const dot = await middle(page.locator('[data-box="enjoy"] .dot'));
	await page.mouse.move(dot.x, dot.y);
	await page.mouse.down();
	await page.mouse.move(dot.x - 80, dot.y, { steps: 6 }); // Between two boxes.
	await page.mouse.up();
	await expect(page.locator('.paper textarea')).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(page.locator('[data-box]')).toHaveCount(boxes + 1);
	await expect(box(page, `enjoy→box-${boxes + 1}`)).toHaveCount(1);
	await tool(page, 'Undo').click();
	await expect(page.locator('[data-box]')).toHaveCount(boxes);
});

test('a new box in the corner starts on the paper', async ({ page }) => {
	await open(page);
	await page.locator('.flow-chart').evaluate((el) => window.scrollBy({ top: el.getBoundingClientRect().top - 90, behavior: 'instant' }));
	await box(page, 'argue').focus();
	const dot = await middle(page.locator('[data-box="argue"] .dot'));
	const edge = (await paper(page).boundingBox())!;
	await page.mouse.move(dot.x, dot.y);
	await page.mouse.down();
	await page.mouse.move(edge.x + 6, edge.y + 6, { steps: 6 });
	await page.mouse.up();
	await page.locator('.paper textarea').fill('Warm the pot first, whatever anybody else tells you');
	const typing = (await page.locator('.paper textarea').boundingBox())!;
	const now = (await paper(page).boundingBox())!;
	expect(typing.x).toBeGreaterThanOrEqual(now.x);
	expect(typing.y).toBeGreaterThanOrEqual(now.y);
});

test('joining with only the keyboard, and odd joins are ignored', async ({ page }) => {
	await open(page);
	const arrows = page.locator('.arrow');
	const count = await arrows.count();
	const joinTo = async (from: string, to: string) => {
		await box(page, from).focus();
		await tool(page, 'Join').focus();
		await page.keyboard.press('Enter');
		await expect(page.getByRole('status').filter({ hasText: 'choose the box' })).toBeVisible();
		await box(page, to).focus();
		await page.keyboard.press('Enter');
		await expect(page.getByRole('status').filter({ hasText: 'choose the box' })).toHaveCount(0);
	};
	await joinTo('kettle', 'kettle'); // To itself.
	await joinTo('kettle', 'milk'); // Already there.
	await expect(arrows).toHaveCount(count);
	await expect(tool(page, 'Undo')).toBeDisabled();
	await joinTo('milk', 'kettle'); // The other way is fine.
	await expect(arrows).toHaveCount(count + 1);
	await expect(box(page, 'milk→kettle')).toBeFocused();
});

test('deleting a box takes its arrows, and keyboard focus stays on the chart', async ({ page }) => {
	await open(page);
	const arrows = await page.locator('.arrow').count();
	await box(page, 'kettle').focus();
	await page.keyboard.press('Delete');
	await expect(box(page, 'kettle')).toHaveCount(0);
	await expect(page.locator('.arrow')).toHaveCount(arrows - 2);
	await expect(box(page, 'milk')).toBeFocused();
	await page.keyboard.press('ControlOrMeta+z');
	await expect(page.locator('.arrow')).toHaveCount(arrows);

	await box(page, 'milk→pour').focus();
	await page.keyboard.press('Delete');
	await expect(box(page, 'milk')).toBeFocused();
	await expect(box(page, 'pour')).toHaveCount(1);
});

test('holding a key down only counts once', async ({ page }) => {
	await open(page);
	const boxes = await page.locator('[data-box]').count();
	await box(page, 'pour').focus();
	for (let i = 0; i < 4; i++) {
		await page.keyboard.down('Delete'); // After the first, Playwright sends these as repeats.
		await page.waitForTimeout(50);
	}
	await page.keyboard.up('Delete');
	await expect(page.locator('[data-box]')).toHaveCount(boxes - 1);

	await box(page, 'milk').focus();
	for (let i = 0; i < 4; i++) {
		await page.keyboard.down('Enter');
		await page.waitForTimeout(50);
		await expect(page.locator('.paper textarea')).toBeFocused();
	}
	await page.keyboard.up('Enter');
});

test('undo half-way through joining forgets the join', async ({ page }) => {
	await open(page);
	await tool(page, 'Add box').click();
	await page.keyboard.press('Escape');
	await tool(page, 'Join').click();
	await page.keyboard.press('ControlOrMeta+z'); // The box it was leaving has gone.
	await expect(tool(page, 'Join')).toHaveAttribute('aria-pressed', 'false');
});

test('after clicking Join, the keyboard still works', async ({ page }) => {
	await open(page);
	await box(page, 'argue').click();
	await tool(page, 'Join').click();
	await expect(box(page, 'argue')).toBeFocused(); // Safari doesn't focus a button when it's clicked.
	await page.keyboard.press('Escape');
	await expect(tool(page, 'Join')).toHaveAttribute('aria-pressed', 'false');

	await tool(page, 'Join').click();
	await box(page, 'pour').focus();
	await page.keyboard.press('Enter');
	await expect(box(page, 'argue→pour')).toBeFocused();
});

test('Escape while dragging an arrow cancels it, wherever you let go', async ({ page }) => {
	await open(page);
	const boxes = await page.locator('[data-box]').count();
	const arrows = await page.locator('.arrow').count();
	await box(page, 'pour').focus();
	const dot = await middle(page.locator('[data-box="pour"] .dot'));
	for (const to of [{ x: dot.x - 80, y: dot.y }, await middle(box(page, 'enjoy'))]) {
		await page.mouse.move(dot.x, dot.y);
		await page.mouse.down();
		await page.mouse.move(to.x, to.y - 10, { steps: 4 });
		await page.keyboard.press('Escape');
		await page.mouse.move(to.x, to.y, { steps: 2 });
		await page.mouse.up();
		await expect(page.locator('[data-box]')).toHaveCount(boxes);
		await expect(page.locator('.arrow')).toHaveCount(arrows);
		await expect(tool(page, 'Undo')).toBeDisabled(); // Nothing slipped into the lists.
	}
});

test('undo waits until a drag is over, so it never loses a step', async ({ page }) => {
	await open(page);
	const pour = box(page, 'pour');
	const { x, y } = await middle(pour);
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x - 40, y, { steps: 4 });
	await page.keyboard.press('ControlOrMeta+z');
	await page.mouse.move(x - 80, y, { steps: 4 });
	await page.mouse.up();
	expect(await place(pour)).toEqual([152, 304]);
	await page.keyboard.press('ControlOrMeta+z');
	expect(await place(pour)).toEqual([232, 304]);
	await expect(page.getByRole('status').filter({ hasText: 'Undone. 0 left.' })).toHaveCount(1);
});

test('after choosing with a mouse, the keys work', async ({ page }) => {
	await open(page);
	const arrows = await page.locator('.arrow').count();
	const at = await middle(box(page, 'milk→pour'));
	await page.mouse.click(at.x, at.y);
	await page.keyboard.press('Delete');
	await expect(page.locator('.arrow')).toHaveCount(arrows - 1);
});

test('a box moved with the keyboard stays in sight', async ({ page }) => {
	await open(page);
	const pour = box(page, 'pour');
	await pour.focus();
	for (const key of ['ArrowRight', 'ArrowDown']) {
		for (let i = 0; i < 90; i++) await page.keyboard.down(key);
		await page.keyboard.up(key);
		const at = await middle(pour);
		const seen = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-box]')?.dataset.box, at);
		expect(seen, key).toBe('pour');
	}
});

test('long words on arrows can always be reached', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 700 });
	await open(page);
	const arrows = await page.locator('.arrow [data-name]').evaluateAll((all) => all.map((el) => (el as HTMLElement).dataset.name!));
	for (const name of arrows) {
		await box(page, name).focus();
		await page.keyboard.press('Enter');
		await page.locator('.paper textarea').fill('Only if you are quite sure that nobody else wants the last one');
		await page.keyboard.press('Enter');
	}
	const lost = await paper(page).evaluate((el) => {
		const edge = el.getBoundingClientRect();
		return [...el.querySelectorAll('.words')].filter((words) => words.getBoundingClientRect().left < edge.left || words.getBoundingClientRect().top < edge.top).length;
	});
	expect(lost).toBe(0);
});

test('a real finger drags a box, and scrolls the page from empty paper', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium lets a test send real touches.');
	await open(page);
	const touch = await page.context().newCDPSession(page);
	const swipe = async (x: number, y: number, across: number, down: number) => {
		await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
		for (let i = 1; i <= 8; i++) {
			await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (across * i) / 8, y: y + (down * i) / 8 }] });
			await page.waitForTimeout(16);
		}
		await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
		await page.waitForTimeout(300);
	};
	const scrolled = () => page.evaluate(() => Math.round(scrollY));
	const pour = box(page, 'pour');
	const at = await middle(pour);
	const before = await scrolled();
	await swipe(at.x, at.y, -40, -40);
	expect(await place(pour)).toEqual([192, 264]);
	expect(await scrolled()).toBe(before);

	const biscuit = await middle(box(page, 'biscuit'));
	await swipe(biscuit.x, biscuit.y - 56, 0, -80); // Between two boxes.
	expect(await scrolled()).toBeGreaterThan(before + 20);
});

test('you can delete everything, then start again', async ({ page }) => {
	await open(page);
	const boxes = await page.locator('[data-box]').count();
	await box(page, 'kettle').focus();
	for (let i = 0; i < boxes; i++) {
		await page.keyboard.press('Delete');
		await expect(page.locator('[data-box]')).toHaveCount(boxes - i - 1);
	}
	await expect(tool(page, 'Add box')).toBeFocused();
	await page.keyboard.press('Enter');
	await page.keyboard.type('Coffee');
	await page.keyboard.press('Enter');
	await expect(page.locator('[data-box]')).toHaveText(/Coffee/);
});

test('it shows the chart without JavaScript, and hides the tools', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/flowchart');
	await expect(page.locator('.paper > svg path')).toHaveCount(8);
	await expect(box(page, 'kettle')).toBeVisible();
	await expect(page.locator('.tools')).toBeHidden();
	await context.close();
});

test('on a narrow phone, the chart scrolls and the page does not', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await open(page);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
	expect(await page.locator('.window').evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
});
