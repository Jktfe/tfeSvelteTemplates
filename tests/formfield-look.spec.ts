import { expect, test } from '@playwright/test';

// Every box-style field (text, dropdown, date, time, text area) should take its look from
// FormField, so it follows the page into the dark and is always 16px (no iPhone zoom).

const boxes = 'input[type="text"], input[type="email"], input[type="date"], input[type="time"], select, textarea';

async function backgrounds(page: import('@playwright/test').Page) {
	return page.locator(`.forms-card :is(${boxes})`).evaluateAll((els) =>
		els.map((el) => {
			const s = getComputedStyle(el);
			const [r, g, b] = s.backgroundColor.match(/\d+/g)!.map(Number);
			return { name: (el as HTMLInputElement).name || el.tagName, light: (r + g + b) / 3, size: s.fontSize };
		})
	);
}

test('in the dark, every box field is dark', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark' });
	await page.goto('/forms', { waitUntil: 'networkidle' });
	const rows = await backgrounds(page);
	expect(rows.length).toBeGreaterThanOrEqual(4);
	for (const r of rows) expect(r.light, `${r.name} should not be pale`).toBeLessThan(90);
});

test('in the light, every box field is white-ish', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await page.goto('/forms', { waitUntil: 'networkidle' });
	for (const r of await backgrounds(page)) expect(r.light, `${r.name} should be pale`).toBeGreaterThan(200);
});

test('box fields use 16px text', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	for (const r of await backgrounds(page)) expect(r.size, r.name).toBe('16px');
});

test('a focused box field shows a solid ring you can see', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	const name = page.locator('.forms-card input[type="text"]').first();
	await name.focus();
	await page.keyboard.press('Shift+Tab');
	await page.keyboard.press('Tab'); // keyboard focus, so :focus-visible applies
	await expect(name).toHaveCSS('outline-style', 'solid');
	await expect(name).not.toHaveCSS('outline-width', '0px');
});

test('check boxes, radios, sliders and the colour picker keep their own look', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	const looks = await page
		.locator('.forms-card :is(input[type="checkbox"], input[type="radio"], input[type="range"], input[type="color"])')
		.evaluateAll((els) =>
			els.map((el) => {
				// Tab to it so :focus-visible and :read-only rules get their chance to apply.
				(el as HTMLElement).focus();
				const s = getComputedStyle(el);
				return { type: (el as HTMLInputElement).type, bg: s.backgroundColor, cursor: s.cursor };
			})
		);
	expect(looks.length).toBeGreaterThanOrEqual(4);
	for (const l of looks) {
		// FormField's quiet "read-only" grey (and its default arrow) must not leak in.
		expect(l.bg, `${l.type} background`).not.toBe('rgb(247, 250, 252)');
		if (l.type === 'range' || l.type === 'color') expect(l.cursor, `${l.type} cursor`).toBe('pointer');
	}
});

test('radios and check boxes still show a ring when tabbed to (a slider rings its thumb, which a test cannot read)', async ({ page, browserName }) => {
	test.skip(browserName === 'webkit', 'Safari does not Tab to radios and check boxes');
	await page.goto('/forms', { waitUntil: 'networkidle' });
	for (const sel of ['input[type="radio"]', 'input[type="checkbox"]']) {
		const el = page.locator(`.forms-card ${sel}`).first();
		await el.scrollIntoViewIfNeeded();
		await el.focus();
		await page.keyboard.press('Shift+Tab');
		await page.keyboard.press('Tab');
		const ring = await el.evaluate((node) => {
			const own = getComputedStyle(node);
			// A radio or check box is drawn by a neighbouring element: look at the next one too.
			const next = node.nextElementSibling ? getComputedStyle(node.nextElementSibling) : own;
			const has = (s: CSSStyleDeclaration) => (s.outlineStyle !== 'none' && s.outlineWidth !== '0px') || s.boxShadow !== 'none';
			return has(own) || has(next) || has(getComputedStyle(node.parentElement!));
		});
		expect(ring, `${sel} needs a visible ring`).toBe(true);
	}
});

test('the slider is 44px tall (easy to land on) and shows a ring for the keyboard', async ({ page, browserName }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	const slider = page.locator('.forms-card input[type="range"]').first();
	const box = await slider.boundingBox();
	expect(box!.height).toBeGreaterThanOrEqual(44);
	test.skip(browserName === 'webkit', 'Safari does not Tab to sliders (the 44px check above passed)');
	await slider.scrollIntoViewIfNeeded();
	await slider.focus();
	await page.keyboard.press('Shift+Tab');
	await page.keyboard.press('Tab');
	await expect(slider).toHaveCSS('outline-style', 'solid');
});

test('the number field + and − buttons are 44px, and they change the number', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	const input = page.locator('.forms-card input[type="number"]').first();
	const plus = page.getByRole('button', { name: /^Increment/ }).first();
	const minus = page.getByRole('button', { name: /^Decrement/ }).first();
	for (const b of [plus, minus]) {
		const box = await b.boundingBox();
		expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44);
	}
	const before = Number(await input.inputValue());
	await plus.click();
	await expect(input).toHaveValue(String(before + 1));
	await minus.click();
	await expect(input).toHaveValue(String(before));
});

test('a switch and a single check box print their label once, not twice', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	for (const text of ['Happy to share a room with another cat?', 'I have told the cat, and they are fine with it']) {
		await expect(page.locator('.forms-card').getByText(text)).toHaveCount(1);
	}
});

test('a switch and a check box can be pressed on their label, with room to tap', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	for (const [text, role] of [['Happy to share a room with another cat?', 'switch'], ['I have told the cat, and they are fine with it', 'checkbox']] as const) {
		const row = page.locator('.forms-card label.switch-container, .forms-card label.checkbox-container', { hasText: text });
		const box = await row.boundingBox();
		expect(box!.height, text).toBeGreaterThanOrEqual(44);
		const input = page.getByRole(role, { name: text });
		const before = await input.isChecked();
		await row.getByText(text).click();
		expect(await input.isChecked(), text).toBe(!before);
	}
});

test('radio and check box rows are at least 44px tall', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	const rows = await page
		.locator('.forms-card label.radio-option, .forms-card label.checkbox-option')
		.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
	expect(rows.length).toBeGreaterThanOrEqual(7);
	for (const h of rows) expect(h).toBeGreaterThanOrEqual(44);
});

test('RangeField reads right to left: the minimum label and the minimum end of the slider are on the same side', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
	const slider = page.locator('.forms-card input[type="range"]').first();
	await slider.scrollIntoViewIfNeeded();
	const box = (await slider.boundingBox())!;
	const labels = slider.locator('xpath=ancestor::*[contains(@class,"range-field-container")]//div[contains(@class,"range-labels")]/span');
	const first = (await labels.nth(0).boundingBox())!;
	const last = (await labels.nth(1).boundingBox())!;
	// The minimum label sits on the right, the maximum on the left.
	expect(first.x).toBeGreaterThan(last.x);
	// Pressing the right-hand end of the slider chooses the minimum.
	await page.mouse.click(box.x + box.width - 3, box.y + box.height / 2);
	const min = Number(await slider.getAttribute('min'));
	await expect(slider).toHaveValue(String(min));
	// Up and down go the same way in every direction (left and right flip, by the browser's own doing).
	await slider.focus();
	await page.keyboard.press('ArrowUp');
	expect(Number(await slider.inputValue())).toBeGreaterThan(min);
	await page.keyboard.press('ArrowDown');
	await expect(slider).toHaveValue(String(min));
});

test('the switch knob stays inside its track right to left', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
	const sw = page.locator('.forms-card .switch-container').first();
	await sw.scrollIntoViewIfNeeded();
	for (const on of [false, true]) {
		if (on) await sw.click();
		await page.waitForTimeout(400); // let the slide finish
		const track = (await sw.locator('.switch-track').boundingBox())!;
		const thumb = (await sw.locator('.switch-thumb').boundingBox())!;
		expect(thumb.x).toBeGreaterThanOrEqual(track.x - 0.5);
		expect(thumb.x + thumb.width).toBeLessThanOrEqual(track.x + track.width + 0.5);
		// Off sits at the start (right), on at the end (left).
		const mid = track.x + track.width / 2;
		expect(thumb.x + thumb.width / 2 > mid).toBe(!on);
	}
});

test('the switch is still drawn in high-contrast mode, and its row anchors the hidden box', async ({ page }) => {
	await page.emulateMedia({ forcedColors: 'active' });
	await page.goto('/forms', { waitUntil: 'networkidle' });
	const sw = page.locator('.forms-card .switch-container').first();
	await expect(sw).toHaveCSS('position', 'relative');
	for (const part of ['.switch-track', '.switch-thumb']) {
		const w = await sw.locator(part).evaluate((e) => parseFloat(getComputedStyle(e).borderTopWidth));
		expect(w).toBeGreaterThan(0);
	}
});

test('the number buttons give the same answers as the browser, even above max', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	const box = page.locator('.forms-card input[type="number"]').first();
	await box.scrollIntoViewIfNeeded();
	await box.evaluate((el: HTMLInputElement) => {
		el.min = '0';
		el.max = '6';
		el.step = '1';
		el.value = '99';
		el.dispatchEvent(new Event('input', { bubbles: true }));
	});
	await page.locator('.forms-card button[aria-label^="Decrement"]').first().click();
	const expected = await page.evaluate(() => {
		const ref = document.createElement('input');
		ref.type = 'number';
		ref.min = '0';
		ref.max = '6';
		ref.value = '99';
		ref.stepDown();
		return ref.value;
	});
	await expect(box).toHaveValue(expected);
});

test('the number buttons add 0.1 three times to 0.3, not 0.30000000000000004', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	const box = page.locator('.forms-card input[type="number"]').first();
	await box.scrollIntoViewIfNeeded();
	await box.evaluate((el: HTMLInputElement) => {
		el.step = '0.1';
		el.min = '0';
		el.max = '10';
		el.value = '0';
		el.dispatchEvent(new Event('input', { bubbles: true }));
	});
	const plus = page.locator('.forms-card button[aria-label^="Increment"]').first();
	for (let i = 0; i < 3; i++) await plus.click();
	await expect(box).toHaveValue('0.3');
});

// Presses a real reset button in the page's own form, as form.reset() runs things in another order.
// Some pages ask "Are you sure?" and call the reset off. The window hears about it last.
for (const who of ['nobody', 'the form', 'the window'] as const) {
	test(`a real reset, with tick boxes and a colour, when ${who} calls it off`, async ({ page }) => {
		await page.goto('/forms', { waitUntil: 'networkidle' });
		await page.evaluate((who) => {
			const form = document.querySelector<HTMLFormElement>('form:has(.color-hex)')!;
			form.insertAdjacentHTML('beforeend', '<button type="reset" id="real-reset">Reset</button>');
			if (who === 'the form') form.addEventListener('reset', (event) => event.preventDefault());
			if (who === 'the window') window.addEventListener('reset', (event) => event.preventDefault());
		}, who);

		const boxes = page.locator('.color-field-container input, .checkbox-group input');
		const look = () =>
			boxes.evaluateAll((all) => (all as HTMLInputElement[]).map((box) => (box.type === 'checkbox' ? box.checked : box.value)));
		const before = await look();
		await page.locator('.color-hex').fill('#00ff00');
		await page.locator('.checkbox-group input:enabled').first().click();
		const changed = await look();
		expect(changed).not.toEqual(before);

		await page.locator('#real-reset').click();
		await page.waitForTimeout(200); // Long enough for a late change to show.
		expect(await look()).toEqual(who === 'nobody' ? before : changed);
	});
}

// These press a real reset button (a script calling form.reset() runs its timing differently).
async function addResetButton(page: import('@playwright/test').Page) {
	await page.evaluate(() => {
		const form = document.querySelector('form.forms-card')!;
		const btn = document.createElement('button');
		btn.type = 'reset';
		btn.id = 'real-reset';
		btn.textContent = 'Reset';
		form.append(btn);
	});
}
const snapshot = (page: import('@playwright/test').Page) =>
	page.evaluate(() =>
		Array.from((document.querySelector('form.forms-card') as HTMLFormElement).elements).map((e) => {
			const i = e as HTMLInputElement;
			return `${i.type}:${i.name}:${i.type === 'checkbox' || i.type === 'radio' ? i.checked : i.value}`;
		})
	);

test('a real reset button puts all ten kinds of field back', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	await addResetButton(page);
	const card = page.locator('form.forms-card');
	const start = await snapshot(page);
	await card.locator('input[name="name"]').fill('Zed');
	await card.locator('button[aria-label^="Increment"]').first().click();
	await card.locator('input[type="range"]').evaluate((el: HTMLInputElement) => {
		el.value = '55';
		el.dispatchEvent(new Event('input', { bubbles: true }));
	});
	await card.locator('input.color-hex').fill('#00ff00');
	await card.locator('input[name="arrival"]').fill('2030-03-03');
	await card.locator('input[name="dinner"]').fill('20:15');
	await card.locator('select[name="room"]').selectOption({ index: 1 });
	await card.locator('input[type="radio"]').nth(1).check();
	await card.locator('.switch-container').first().click();
	await card.locator('label.checkbox-option').first().click();
	await card.locator('textarea').fill('Changed');
	await card.locator('label.checkbox-container').first().click();
	expect(await snapshot(page)).not.toEqual(start);
	await page.locator('#real-reset').click();
	await page.waitForTimeout(300);
	expect(await snapshot(page)).toEqual(start);
});

test('the number beside the slider goes back too, from a button or from code', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	await addResetButton(page);
	const slider = page.locator('form.forms-card input[type="range"]');
	const shown = page.locator('form.forms-card .range-value');
	await expect(shown).toHaveText('20');
	for (const from of ['button', 'code', 'button']) {
		await slider.evaluate((el: HTMLInputElement) => {
			el.value = '55';
			el.dispatchEvent(new Event('input', { bubbles: true }));
		});
		await expect(shown, from).toHaveText('55');
		if (from === 'button') await page.locator('#real-reset').click();
		else await slider.evaluate((el: HTMLInputElement) => el.form!.reset());
		await expect(shown, from).toHaveText('20');
		await expect(slider, from).toHaveValue('20');
	}
});
