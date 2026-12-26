import { expect, test, type Page } from '@playwright/test';

const focused = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '');
const press = async (page: Page, ...keys: string[]) => {
	for (const key of keys) await page.keyboard.press(key);
};

/** The first picker, open, on a page where today is Wednesday 10 June 2026. */
async function openDatePicker(page: Page) {
	await page.clock.setFixedTime(new Date(2026, 5, 10, 12));
	await page.goto('/datepicker', { waitUntil: 'networkidle' });
	await page.locator('.field').first().click();
	await expect(page.locator('dialog[open]')).toBeVisible();
}

test('DatePicker: choosing a day closes it, and the button says the day', async ({ page }) => {
	await openDatePicker(page);
	await page.locator('dialog[open]').getByRole('button', { name: /25 June 2026/ }).click();
	await expect(page.locator('dialog[open]')).toHaveCount(0);
	const button = page.getByRole('button', { name: 'Start going to the gym: 25 June 2026' });
	await expect(button).toBeFocused();
	await expect(page.getByRole('status').filter({ hasText: '15 days of not going' })).toBeVisible();
	await button.click();
	await expect(page.locator('dialog[open] [aria-selected="true"]')).toHaveText('25');
	expect(await focused(page)).toMatch(/25 June 2026/);
});

test('DatePicker: every key goes where it should', async ({ page }) => {
	await openDatePicker(page);
	// The first day allowed is tomorrow.
	expect(await focused(page)).toMatch(/Thursday.* 11 June 2026/);
	for (const [key, day] of [
		['ArrowLeft', /11 June/], // Not today, obviously.
		['ArrowRight', /12 June/],
		['ArrowDown', /19 June/],
		['Home', /Monday.* 15 June/],
		['End', /Sunday.* 21 June/],
		['ArrowUp', /14 June/],
		['PageDown', /14 July/],
		['PageUp', /14 June/]
	] as const) {
		await press(page, key);
		await expect.poll(() => focused(page), key).toMatch(day);
	}
	await press(page, 'Enter');
	await expect(page.locator('.field').first()).toHaveText('14 June 2026');
});

test('DatePicker: the end of a long month goes to the end of a short one', async ({ page }) => {
	await openDatePicker(page);
	await press(page, ...Array(7).fill('PageDown'));
	await expect.poll(() => focused(page)).toMatch(/11 January 2027/);
	await press(page, ...Array(20).fill('ArrowRight'));
	await press(page, 'PageDown');
	await expect.poll(() => focused(page)).toMatch(/28 February 2027/);
});

test('DatePicker: Escape and a click outside both close it, and choose nothing', async ({ page }) => {
	await openDatePicker(page);
	await press(page, 'Escape');
	await expect(page.locator('dialog[open]')).toHaveCount(0);
	await expect(page.locator('.field').first()).toBeFocused();
	await page.locator('.field').first().click();
	await page.locator('caption:visible').click(); // Inside, so it stays open.
	const edge = (await page.locator('dialog[open]').boundingBox())!;
	await page.mouse.click(edge.x + 5, edge.y + edge.height / 2); // A near miss is inside too.
	await expect(page.locator('dialog[open]')).toHaveCount(1);
	await page.mouse.click(4, 4);
	await expect(page.locator('dialog[open]')).toHaveCount(0);
	await expect(page.locator('.field').first()).toHaveText('Choose a day');
});

test('DatePicker: the month arrows keep the keyboard, and stop at the first month', async ({ page }) => {
	await openDatePicker(page);
	const next = page.locator('dialog[open]').getByRole('button', { name: 'Next month' });
	await next.focus();
	await press(page, 'Enter', 'Enter');
	await expect(page.locator('dialog[open] caption')).toHaveText('August 2026');
	await expect(next).toBeFocused();
	const previous = page.locator('dialog[open]').getByRole('button', { name: 'Previous month' });
	// The last two clicks land on a stopped arrow. Playwright won't click one of those unless it's forced.
	for (let i = 0; i < 4; i++) await previous.click({ force: true });
	await expect(page.locator('dialog[open] caption')).toHaveText('June 2026');
	await expect(previous).toHaveAttribute('aria-disabled', 'true');
});

test('DatePicker: it speaks French', async ({ page }) => {
	await openDatePicker(page);
	await press(page, 'Escape');
	await page.locator('.field').nth(1).click();
	await expect(page.locator('dialog[open] caption')).toHaveText('juin 2026');
	await expect(page.locator('dialog[open] th').first()).toHaveText('lun.');
});

/** The days Grandma is staying. */
const visit = (page: Page) => page.locator('.date-range [aria-selected="true"]');

test('DateRangePicker: the keyboard can choose a whole visit, across two months', async ({ page }) => {
	await page.goto('/daterangepicker', { waitUntil: 'networkidle' });
	const start = page.locator('.date-range .first .day');
	await expect(visit(page)).toHaveCount(4);
	await expect(page.locator('.date-range [tabindex="0"]')).toHaveCount(1);
	await start.focus();
	await press(page, 'Enter');
	await expect(page.getByText('And when is she leaving?')).toBeVisible();
	const before = await focused(page);
	await press(page, 'PageDown', 'PageDown', 'PageDown');
	await expect.poll(() => focused(page)).not.toBe(before);
	await expect(page.locator('.date-range [tabindex="0"]')).toBeFocused();
	await press(page, 'Enter');
	await expect(page.getByText('She lives here now.')).toBeVisible();
});

test('DateRangePicker: days light up as you point at them', async ({ page }) => {
	await page.goto('/daterangepicker', { waitUntil: 'networkidle' });
	const next = page.locator('.date-range table').nth(1).locator('.day');
	await next.nth(4).click();
	await expect(visit(page)).toHaveCount(1);
	await next.nth(9).hover();
	await expect(visit(page)).toHaveCount(6);
	await next.nth(1).hover();
	await expect(visit(page)).toHaveCount(1);
	await next.nth(9).click();
	await expect(page.getByText("5 nights. She's bringing her own kettle.")).toBeVisible();
});

test('DateRangePicker: two on one page keep to themselves', async ({ page }) => {
	await page.goto('/daterangepicker', { waitUntil: 'networkidle' });
	// The old one looked for days in the whole page, so this copy of the calendar would have taken the keyboard.
	await page.locator('.date-range').evaluate((el) => {
		const copy = el.cloneNode(true) as HTMLElement;
		copy.id = 'copy';
		el.before(copy);
	});
	await page.locator('.date-range:not(#copy) .first .day').focus();
	await press(page, 'ArrowRight');
	expect(await page.evaluate(() => !!document.activeElement?.closest('.date-range:not(#copy)'))).toBe(true);
});

test('both fit on a small phone with doubled text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	for (const [route, calendar] of [
		['datepicker', 'dialog[open]'],
		['daterangepicker', '.date-range']
	]) {
		await page.goto('/' + route, { waitUntil: 'networkidle' });
		await page.addStyleTag({ content: 'html { font-size: 200% }' });
		if (route === 'datepicker') await page.locator('.field').first().click();
		const spare = await page.locator(calendar).evaluate((el) => {
			const right = el.getBoundingClientRect().right;
			return Math.min(...[...el.querySelectorAll('caption, .day')].map((part) => right - part.getBoundingClientRect().right));
		});
		expect(spare, route).toBeGreaterThanOrEqual(0);
		const crowded = await page.locator(calendar).evaluate((el) => [...el.querySelectorAll('th, .day')].filter((part) => part.scrollWidth > part.clientWidth).length);
		expect(crowded, route).toBe(0);
	}
});

test('right to left: the arrows are apart, point outwards, and the keys go the way they say', async ({ page }) => {
	for (const [route, calendar] of [
		['datepicker', 'dialog[open]'],
		['daterangepicker', '.date-range']
	]) {
		await page.goto('/' + route, { waitUntil: 'networkidle' });
		await page.evaluate(() => (document.documentElement.dir = 'rtl'));
		if (route === 'datepicker') await page.locator('.field').first().click();
		const previous = (await page.locator(calendar).getByRole('button', { name: 'Previous month' }).boundingBox())!;
		const next = (await page.locator(calendar).getByRole('button', { name: 'Next month' }).boundingBox())!;
		expect(previous.x, route).toBeGreaterThan(next.x + next.width);

		const day = page.locator(`${calendar} [tabindex="0"]`);
		await day.focus();
		await press(page, 'PageDown', 'Home', 'ArrowRight', 'ArrowLeft', 'ArrowLeft'); // Now it's on the second day of a week.
		const from = (await day.boundingBox())!;
		await press(page, 'ArrowLeft');
		await expect.poll(async () => (await day.boundingBox())!.x, route).toBeLessThan(from.x);
		expect((await day.boundingBox())!.y).toBe(from.y);
	}
});

/** Puts a picker in a form, and gives back ways to see what it would send, and to reset it. */
async function inForm(page: Page, picker: string) {
	await page.locator(picker).first().evaluate((el) => {
		const form = document.createElement('form');
		form.id = 'trial';
		el.replaceWith(form);
		form.append(el);
	});
	const form = page.locator('#trial');
	return {
		sent: () => form.evaluate((el: HTMLFormElement) => [...new FormData(el)].map((pair) => pair.join(' '))),
		reset: () => form.evaluate((el: HTMLFormElement) => el.reset()),
		cancelResets: () => form.evaluate((el) => el.addEventListener('reset', (event) => event.preventDefault()))
	};
}

test('DatePicker: a form sends the day, and a reset puts it back', async ({ page }) => {
	await openDatePicker(page);
	await page.keyboard.press('Escape');
	const form = await inForm(page, '.date-picker');
	const field = page.locator('.field').first();
	expect(await form.sent()).toEqual(['gym ']);
	const choose = async () => {
		await field.click();
		await page.locator('dialog[open]').getByRole('button', { name: /25 June 2026/ }).click();
	};
	await choose();
	expect(await form.sent()).toEqual(['gym 2026-06-25']);
	await form.reset();
	await expect(field).toHaveText('Choose a day');
	expect(await form.sent()).toEqual(['gym ']);

	await choose();
	await form.cancelResets();
	await form.reset();
	await page.waitForTimeout(100);
	expect(await form.sent()).toEqual(['gym 2026-06-25']);
});

test('DatePicker: holding Enter opens it once, or chooses once', async ({ page }) => {
	await openDatePicker(page);
	const hold = async () => {
		for (let i = 0; i < 4; i++) { // An even number, or opening and shutting could end up right by luck.
			await page.keyboard.down('Enter');
			await page.waitForTimeout(40);
		}
		await page.keyboard.up('Enter');
	};
	await hold();
	await expect(page.locator('dialog[open]')).toHaveCount(0);
	await expect(page.locator('.field').first()).toHaveText('11 June 2026');
	await hold();
	await expect(page.locator('dialog[open]')).toBeVisible();
});

test('DateRangePicker: a form sends both days, and a reset puts them back', async ({ page }) => {
	await page.clock.setFixedTime(new Date(2026, 5, 10, 12));
	await page.goto('/daterangepicker', { waitUntil: 'networkidle' });
	const form = await inForm(page, '.date-range');
	const start = ['visit-start 2026-06-13', 'visit-end 2026-06-16'];
	expect(await form.sent()).toEqual(start);
	for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Next month' }).click();
	await page.getByRole('button', { name: /20 September 2026/ }).click();
	expect(await form.sent()).toEqual(['visit-start 2026-09-20']);
	await form.reset();
	await expect.poll(form.sent).toEqual(start);
	await expect(page.locator('caption').first()).toHaveText('June 2026'); // It goes back to the month they can see it in.

	await page.getByRole('button', { name: /20 June 2026/ }).click();
	await form.cancelResets();
	await form.reset();
	await page.waitForTimeout(100);
	expect(await form.sent()).toEqual(['visit-start 2026-06-20']);
});

test('DateRangePicker: holding Enter chooses the first day, not both', async ({ page }) => {
	await page.goto('/daterangepicker', { waitUntil: 'networkidle' });
	await page.locator('.day:not(:disabled)').nth(8).focus();
	for (let i = 0; i < 4; i++) await page.keyboard.down('Enter');
	await page.keyboard.up('Enter');
	await expect(page.locator('[aria-pressed="true"]')).toHaveCount(1);
	await expect(page.getByRole('status').filter({ hasText: 'when is she leaving' })).toBeVisible();
});

test('both: the chosen days and today stand out in high contrast', async ({ page, browserName }) => {
	test.skip(browserName === 'webkit', 'Safari has no high-contrast mode');
	await page.emulateMedia({ forcedColors: 'active' });
	const look = (thing: string) =>
		page.locator(thing).first().evaluate((el) => {
			const { backgroundColor, borderTopWidth } = getComputedStyle(el);
			return { backgroundColor, borderTopWidth };
		});
	await page.clock.setFixedTime(new Date(2026, 5, 10, 12));
	await page.goto('/daterangepicker', { waitUntil: 'networkidle' });
	const plain = await look('td:has(.day:not(:disabled)):not([aria-selected="true"])');
	const between = await look('td[aria-selected="true"]:not(.first, .last)');
	expect(between.backgroundColor).not.toBe(plain.backgroundColor);
	expect(parseFloat((await look('.day[aria-current]')).borderTopWidth)).toBeGreaterThan(0);

	await openDatePicker(page);
	await page.locator('dialog[open]').getByRole('button', { name: /25 June 2026/ }).click();
	await page.locator('.field').first().click();
	const day = await look('[aria-selected="true"] .day');
	expect(day.backgroundColor).not.toBe((await look('td:not([aria-selected="true"]) .day:not(:disabled)')).backgroundColor);
	expect(parseFloat((await look('.day[aria-current]')).borderTopWidth)).toBeGreaterThan(0);
});

test.describe('fourteen hours ahead of London', () => {
	test.use({ timezoneId: 'Pacific/Kiritimati' });

	test('both send the day they say, not the day before', async ({ page }) => {
		// Early on 10 June there, and still 9 June in London.
		await page.clock.setFixedTime(new Date('2026-06-09T12:00:00Z'));
		await page.goto('/datepicker', { waitUntil: 'networkidle' });
		await page.locator('.field').first().click();
		await expect(page.locator('dialog[open] [aria-current]')).toHaveText('10');
		await page.locator('dialog[open]').getByRole('button', { name: /25 June 2026/ }).click();
		await expect(page.locator('.field').first()).toHaveText('25 June 2026');
		expect(await (await inForm(page, '.date-picker')).sent()).toEqual(['gym 2026-06-25']);

		await page.goto('/daterangepicker', { waitUntil: 'networkidle' });
		await page.getByRole('button', { name: /20 June 2026/ }).click();
		await page.getByRole('button', { name: /22 June 2026/ }).click();
		expect(await (await inForm(page, '.date-range')).sent()).toEqual(['visit-start 2026-06-20', 'visit-end 2026-06-22']);
	});
});
