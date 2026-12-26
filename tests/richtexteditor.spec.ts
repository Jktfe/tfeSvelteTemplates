import { expect, test, type Locator } from '@playwright/test';

async function selectContents(element: Locator) {
	await element.evaluate((el) => {
		(el.closest('[contenteditable]') as HTMLElement).focus();
		const range = document.createRange();
		range.selectNodeContents(el);
		window.getSelection()!.removeAllRanges();
		window.getSelection()!.addRange(range);
	});
}

test.beforeEach(async ({ page }) => {
	await page.goto('/richtexteditor', { waitUntil: 'networkidle' });
});

test('clear formatting preserves words and can be undone and redone', async ({
	page,
	hasTouch
}) => {
	const editor = page.getByRole('textbox').first();
	const original = await editor.textContent();
	await selectContents(editor.locator('strong'));
	const clear = page.getByRole('button', { name: 'Clear formatting' }).first();
	if (hasTouch) await clear.tap();
	else await clear.click();
	const output = page.locator('.rte-demo-code');
	await expect(editor).toHaveText(original!);
	await expect(output).not.toContainText(/<(b|strong)>/);
	await page.evaluate(() => document.execCommand('undo'));
	await expect(output).toContainText(/<(b|strong)>two in the morning/);
	await page.evaluate(() => document.execCommand('redo'));
	await expect(editor).toHaveText(original!);
	await expect(output).not.toContainText(/<(b|strong)>/);
});

test('the list button follows the current selection', async ({ page }) => {
	const seeded = page.getByRole('textbox').nth(1);
	const bullet = page.getByRole('button', { name: 'Bullet list' }).nth(1);
	await seeded.focus();
	await seeded
		.locator('li')
		.first()
		.evaluate((el) => getSelection()!.collapse(el.firstChild, 1));
	await expect(bullet).toHaveAttribute('aria-pressed', 'true');
	await seeded
		.locator('p')
		.first()
		.evaluate((el) => getSelection()!.collapse(el, 0));
	await expect(bullet).toHaveAttribute('aria-pressed', 'false');
});

for (const name of [
	'Bold',
	'Italic',
	'Underline',
	'Heading',
	'Bullet list',
	'Numbered list',
	'Insert link'
]) {
	test(`${name} keeps the selection and supports undo and redo`, async ({ page, hasTouch }) => {
		await page.setViewportSize({ width: hasTouch ? 320 : 1200, height: hasTouch ? 360 : 800 });
		const editor = page.getByRole('textbox').first();
		const output = page.locator('.rte-demo-code');
		const before = await output.innerText();
		const button = page.getByRole('button', { name, exact: true }).first();
		await button.scrollIntoViewIfNeeded();
		await selectContents(editor.locator('p').first());
		if (name === 'Insert link')
			page.once('dialog', (dialog) => dialog.accept('https://example.com/'));
		if (hasTouch) await button.tap();
		else await button.click();
		await expect(output).not.toHaveText(before);
		const after = await output.innerText();
		await expect(editor).toContainText('Dear upstairs neighbour');
		if (name !== 'Insert link') await expect(button).toHaveAttribute('aria-pressed', 'true');
		else await expect(editor.locator('a')).toHaveText('Dear upstairs neighbour,');
		await page.evaluate(() => document.execCommand('undo'));
		await expect(output).toHaveText(before);
		await page.evaluate(() => document.execCommand('redo'));
		await expect(output).toHaveText(after);
	});
}

test('a formatted paste keeps text and paragraphs and supports undo', async ({ page }) => {
	const editor = page.getByRole('textbox').first();
	const output = page.locator('.rte-demo-code');
	const before = await output.innerText();
	await selectContents(editor);
	await editor.evaluate((el) => {
		const data = new DataTransfer();
		data.setData(
			'text/html',
			'<div><p class="MsoNormal"><span style="font-size:18pt">Dear <strong>Pat</strong></span></p><p>We play <a href="https://example.org/">duets</a>.</p></div>'
		);
		el.dispatchEvent(
			new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })
		);
	});
	await expect(output).toContainText('duets');
	await expect(output).toContainText(/<(strong|b)>Pat/);
	await expect(output).not.toContainText(/style=|MsoNormal/);
	await expect(editor.locator('a')).toHaveAttribute('href', 'https://example.org/');
	expect(await editor.innerText()).toMatch(/Pat\s*\n\s*We play/);
	const after = await output.innerText();
	await page.evaluate(() => document.execCommand('undo'));
	await expect(output).toHaveText(before);
	await page.evaluate(() => document.execCommand('redo'));
	await expect(output).toHaveText(after);
});

test('typing, Bold and Clear survive a native undo and redo cycle', async ({ page }) => {
	const editor = page.getByRole('textbox').first();
	const output = page.locator('.rte-demo-code');
	const original = await output.innerText();
	await editor.fill('Keep these words');
	await selectContents(editor);
	await page.getByRole('button', { name: 'Bold', exact: true }).first().click();
	const bold = await output.innerText();
	await page.getByRole('button', { name: 'Clear formatting' }).first().click();
	await expect(editor).toHaveText('Keep these words');
	await expect(output).not.toContainText(/<(strong|b)>/);
	const clean = await output.innerText();
	await page.evaluate(() => document.execCommand('undo'));
	// WebKit can combine typing and both commands into a single undo step.
	expect([original, bold]).toContain(await output.innerText());
	await page.evaluate(() => document.execCommand('redo'));
	await expect(output).toHaveText(clean);
});

test('paste strips an unsupported link and SVG before insertion', async ({ page }) => {
	const editor = page.getByRole('textbox').first();
	await selectContents(editor);
	await editor.evaluate((el) => {
		const data = new DataTransfer();
		data.setData(
			'text/html',
			'<p><em><a href="java&#10;script:">Keep me</a></em></p><svg><title>Discard</title></svg>'
		);
		el.dispatchEvent(
			new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })
		);
	});
	await expect(editor).toHaveText('Keep me');
	await expect(editor.locator('a,svg')).toHaveCount(0);
	await expect(page.locator('.rte-demo-code')).not.toContainText(/href|svg|Discard/);
});

test('keyboard toolbar restores selected words', async ({ page }) => {
	const editor = page.getByRole('textbox').first();
	await selectContents(editor.locator('p').first());
	await page.keyboard.press('Shift+Tab');
	await expect(page.getByRole('button', { name: 'Bold', exact: true }).first()).toBeFocused();
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('Enter');
	await expect(editor.locator('i,em').first()).toHaveText('Dear upstairs neighbour,');
});

test('plain text paste preserves literal markup', async ({ page }) => {
	const editor = page.getByRole('textbox').first();
	await selectContents(editor);
	await editor.evaluate((el) => {
		const data = new DataTransfer();
		data.setData('text/plain', '<b>Literal</b>');
		el.dispatchEvent(
			new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })
		);
	});
	await expect(editor).toHaveText('<b>Literal</b>');
	await expect(editor.locator('b')).toHaveCount(0);
	await expect(page.locator('.rte-demo-code')).toContainText('&lt;b&gt;Literal&lt;/b&gt;');
});

test('document paste keeps intentional emphasis only', async ({ page }) => {
	const editor = page.getByRole('textbox').first();
	await selectContents(editor);
	await editor.evaluate((el) => {
		const data = new DataTransfer();
		data.setData(
			'text/html',
			'<b style="font-weight:normal"><p><span>Plain </span><span style="font-weight:700;color:red">bold</span> <span style="font-style:italic">italic</span> <span style="font-weight:bold;font-style:italic">both</span></p></b>'
		);
		el.dispatchEvent(
			new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })
		);
	});
	const output = page.locator('.rte-demo-code');
	await expect(output).not.toContainText(/style=|<b>.*Plain|<strong>.*Plain/);
	await expect(output).toContainText(/<(b|strong)>bold/);
	await expect(output).toContainText(/<(i|em)>italic/);
	await expect(output).toContainText(/<(b|strong)><(i|em)>both|<(i|em)><(b|strong)>both/);
});

test('both kinds of list have markers', async ({ page }) => {
	const editor = page.getByRole('textbox').nth(1);
	const marker = () =>
		editor
			.locator('li')
			.first()
			.evaluate((el) => getComputedStyle(el).listStyleType);
	expect(await marker()).toBe('disc');
	await selectContents(editor.locator('li').first());
	await page.getByRole('button', { name: 'Numbered list' }).nth(1).click();
	expect(await marker()).toBe('decimal');
});

test('returning to the toolbar finds the last tool', async ({ page }) => {
	const first = page.getByRole('button', { name: 'Bold', exact: true }).first();
	await first.focus();
	await page.keyboard.press('End');
	await page.keyboard.press('ArrowLeft');
	await page.keyboard.press('Tab');
	await page.keyboard.press('Shift+Tab');
	await expect(page.getByRole('button', { name: 'Insert link' }).first()).toBeFocused();
});
