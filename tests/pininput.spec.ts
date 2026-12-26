import { expect, test, type Page } from '@playwright/test';

const box = (page: Page) => page.locator('.gran input');
const reason = (page: Page) => page.locator('.gran [role="alert"]');

/** Copies and pastes for real, so the browser does everything it would for a person. */
async function paste(page: Page, text: string) {
	await page.evaluate((text) => {
		const area = Object.assign(document.createElement('textarea'), { id: 'copy-me', value: text });
		document.body.append(area);
		area.select();
	}, text);
	await page.keyboard.press('ControlOrMeta+c');
	await page.evaluate(() => document.querySelector('#copy-me')!.remove());
	await box(page).focus();
	await page.keyboard.press('ControlOrMeta+v');
}

test.beforeEach(async ({ page }) => {
	await page.goto('/pininput', { waitUntil: 'networkidle' });
});

test('a phone can fill in the whole code at once', async ({ page }) => {
	await expect(box(page)).toHaveAttribute('autocomplete', 'one-time-code');
	await expect(box(page)).toHaveAttribute('inputmode', 'numeric');
	await box(page).fill('482913');
	await expect(page.locator('.tin.open')).toBeVisible();
});

test('keeps what fits, and leaves out what doesn’t', async ({ page }) => {
	await box(page).click();
	await page.keyboard.type('48a2 9');
	await expect(box(page)).toHaveValue('4829');
	await page.keyboard.type('117');
	await expect(box(page)).toHaveValue('482911');
});

test('typing in the middle of a full code never loses a digit', async ({ page }) => {
	await box(page).fill('482911');
	await box(page).evaluate((el: HTMLInputElement) => el.setSelectionRange(3, 3));
	await page.keyboard.type('5');
	await expect(box(page)).toHaveValue('482911');
	expect(await box(page).evaluate((el: HTMLInputElement) => el.selectionStart)).toBe(3);
});

test('a wrong code stays, says why, and one digit can be changed', async ({ page }) => {
	await box(page).fill('482911');
	await expect(reason(page)).toHaveText('Nice try.');
	await expect(box(page)).toHaveValue('482911');
	await expect(box(page)).toHaveAccessibleDescription('Nice try.');
	await box(page).press('End');
	await box(page).press('Backspace');
	await box(page).press('3');
	await expect(reason(page)).toHaveText('');
	await expect(page.locator('.tin.open')).toBeVisible();
	await expect(box(page)).toBeFocused();
});

test('pasting a code replaces what’s there, and the same one again is another try', async ({ page }) => {
	await box(page).fill('12');
	await paste(page, '482 914');
	await expect(box(page)).toHaveValue('482914');
	await expect(reason(page)).toHaveText('Nice try.');
	await paste(page, '482-914');
	await expect(reason(page)).toHaveText('The tin is not impressed.');
	await page.keyboard.type(' ');
	await expect(reason(page)).toHaveText('The tin is not impressed.');
});

test('a paste that isn’t a code changes nothing, and says why', async ({ page }) => {
	await box(page).fill('12');
	for (const text of ['Your code is 482913. It lasts 10 minutes.', '4829137']) {
		await paste(page, text);
		await expect(box(page)).toHaveValue('12');
		await expect(reason(page)).toHaveText('That isn’t a code with 6 digits.');
		await box(page).press('Backspace');
		await expect(reason(page)).toHaveText('');
		await box(page).press('2');
	}
});

test('wide digits work', async ({ page }) => {
	await paste(page, '４８２');
	await expect(box(page)).toHaveValue('482');
});

test('every character sits in its own square, and nothing scrolls', async ({ page }) => {
	for (const width of [900, 320]) {
		await page.setViewportSize({ width, height: 800 });
		const input = page.locator('form input');
		await input.fill('MEOW2DAY');
		await input.press('End');
		const off = await input.evaluate((el: HTMLInputElement) => {
			const style = getComputedStyle(el);
			const ruler = document.createElement('canvas').getContext('2d')!;
			ruler.font = style.font;
			const letter = ruler.measureText('0').width;
			const squares = [...el.parentElement!.querySelectorAll('span')].map((square) => square.getBoundingClientRect());
			const first = el.getBoundingClientRect().left + parseFloat(style.paddingLeft) + letter / 2;
			const each = letter + parseFloat(style.letterSpacing);
			return Math.max(...squares.map((square, i) => Math.abs(first + i * each - (square.left + square.width / 2))));
		});
		expect(off, `at ${width}px`).toBeLessThan(1.5);
		expect(await input.evaluate((el) => el.scrollLeft + el.parentElement!.scrollLeft)).toBe(0);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	}
});

test('a letter typed over some digits changes nothing', async ({ page }) => {
	await box(page).click();
	await page.keyboard.type('4829');
	await box(page).evaluate((el: HTMLInputElement) => el.setSelectionRange(1, 3));
	await page.keyboard.press('x');
	await expect(box(page)).toHaveValue('4829');
	await page.keyboard.type('1');
	await expect(box(page)).toHaveValue('48219');
});

test('works in a form, and a reset clears it', async ({ page }) => {
	const input = page.locator('form input');
	const send = page.getByRole('button', { name: 'I’m coming' });
	await input.pressSequentially('MEOW');
	await send.click();
	await expect(page.locator('form .verdict')).toHaveText('');
	await input.pressSequentially('2day');
	await send.click();
	await expect(page.locator('form .verdict')).toContainText('MEOW2day is on the list');
	await page.getByRole('button', { name: 'Start again' }).click();
	await expect(input).toHaveValue('');
	await expect(page.locator('form span.next')).toHaveCount(1);
});

test('shares a row on a small phone without sticking out', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	const over = await page.locator('form .pin-input').evaluate((el) => {
		const row = document.createElement('div');
		row.style.cssText = 'display: flex; width: 250px';
		el.before(row);
		row.append('Hi', el);
		return el.querySelector('.squares')!.getBoundingClientRect().right - row.getBoundingClientRect().right;
	});
	expect(over).toBeLessThanOrEqual(0.5);
});

test('right to left, the code still reads from left to right', async ({ page }) => {
	await page.locator('.demo').evaluate((el: HTMLElement) => (el.dir = 'rtl'));
	const places = await page.locator('.gran .squares span').evaluateAll((all) => all.map((el) => el.getBoundingClientRect().left));
	expect(places).toEqual([...places].sort((a, b) => a - b));
	await expect(box(page)).toHaveCSS('direction', 'ltr');
});

test('putting the lid back takes the keyboard to the box', async ({ page }) => {
	await box(page).fill('482913');
	await page.getByRole('button', { name: 'Put the lid back on' }).click();
	await expect(box(page)).toBeFocused();
	await expect(box(page)).toHaveValue('');
});

test('the browser’s own colours don’t cover the squares when it fills in the code', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can pretend that it filled in the box.');
	await page.emulateMedia({ colorScheme: 'dark' });
	await box(page).fill('482911');
	const colour = await page.locator('.gran label').evaluate((el) => getComputedStyle(el).color);

	const devtools = await page.context().newCDPSession(page);
	await devtools.send('DOM.enable');
	await devtools.send('CSS.enable');
	const { root } = await devtools.send('DOM.getDocument');
	const { nodeId } = await devtools.send('DOM.querySelector', { nodeId: root.nodeId, selector: '.gran input' });
	await devtools.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['autofill'] });

	expect(await box(page).evaluate((el) => el.matches(':autofill'))).toBe(true);
	await expect(box(page)).toHaveCSS('background-clip', 'text');
	await expect(box(page)).toHaveCSS('-webkit-text-fill-color', colour);
});

test('a reset that somebody cancels leaves the code alone', async ({ page }) => {
	const input = page.locator('form input');
	await input.pressSequentially('MEOW');
	await page.locator('form:has(.pin-input)').evaluate((form: HTMLFormElement) => {
		form.addEventListener('reset', (event) => event.preventDefault());
		form.reset();
	});
	await page.waitForTimeout(100);
	await expect(input).toHaveValue('MEOW');
});
