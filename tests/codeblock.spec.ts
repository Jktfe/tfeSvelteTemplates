import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'clipboard', {
			value: { writeText: async (text: string) => { document.body.dataset.copied = text; } }
		});
	});
});

test('selecting a recipe and pressing Copy both omit the diff markers and line numbers', async ({ page }) => {
	await page.goto('/codeblock', { waitUntil: 'networkidle' });
	const preview = page.locator('.cb-preview');
	const expected = 'function bake() {\n  sugar(100);\n  salt(100);\n\n  wait(12);\n  wait(120);\n  serve();\n}';
	const code = preview.locator('code');
	await expect(preview.getByRole('group', { name: 'Code', exact: true })).toBeVisible();
	await page.getByLabel('Highlight line ranges').fill('4');
	await expect(code.locator('.highlighted')).toHaveAttribute('data-line', '4');
	expect(await code.evaluate(el => [...el.querySelectorAll('.line')].every(row =>
		Math.abs(row.getBoundingClientRect().width - el.getBoundingClientRect().width) < 1
	))).toBe(true);
	await expect(code).toHaveJSProperty('textContent', expected);
	const selected = await code.evaluate(el => {
		const selection = window.getSelection()!;
		selection.selectAllChildren(el);
		return selection.toString();
	});
	expect(selected).toBe(expected);
	await preview.getByRole('button', { name: 'Copy code' }).click();
	await expect(page.locator('body')).toHaveAttribute('data-copied', expected);
	await expect(preview.getByRole('button', { name: 'Copied' })).toBeVisible();
});

test('a mouse drag through terminal commands leaves out the prompts', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 930 });
	await page.goto('/codeblock', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: /^Terminal/ }).click();
	await page.getByRole('button', { name: 'bash', exact: true }).click();
	const code = page.locator('.cb-preview code');
	await code.evaluate(el => el.scrollIntoView({ block: 'center' }));
	const box = (await code.boundingBox())!;
	await page.mouse.move(box.x - 3, box.y + 6);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width - 4, box.y + box.height - 6, { steps: 12 });
	await page.mouse.up();
	const expected = 'echo "Checking the biscuit tin…"\nls biscuits/\necho "No survivors"';
	expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(expected);
});

test('only a horizontally scrolling sample adds a Tab stop', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 844 });
	await page.goto('/codeblock', { waitUntil: 'networkidle' });
	const sample = page.locator('.cb-preview');
	const pre = sample.locator('pre');
	await page.getByRole('button', { name: /^Lined/ }).click();
	await expect(pre).not.toHaveAttribute('tabindex', '0');
	await page.getByLabel('Wrap long lines').uncheck();
	await expect(pre).toHaveAttribute('tabindex', '0');
	expect(await pre.locator('code').evaluate(el => [...el.querySelectorAll('.line')].every(row =>
		Math.abs(row.getBoundingClientRect().width - el.getBoundingClientRect().width) < 1
	))).toBe(true);
	await sample.locator('.copy-btn').focus();
	await page.keyboard.press('Tab');
	await expect(pre).toBeFocused();
	// WebKit scrolls while the key is held. An instantaneous keyup can cancel it.
	await page.keyboard.press('ArrowRight', { delay: 120 });
	await expect.poll(() => pre.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
	await page.setViewportSize({ width: 1440, height: 930 });
	await expect(pre).not.toHaveAttribute('tabindex', '0');
});

for (const path of ['/sankey', '/flipcard']) {
	test(path + ' copies its catalogue snippet with its whitespace intact', async ({ page }) => {
		await page.goto(path, { waitUntil: 'networkidle' });
		const example = page.locator('.codeblock.variant-titled').last();
		const text = await example.locator('code').textContent();
		expect(text).toContain('import ');
		await example.locator('.copy-btn').click();
		expect(await page.locator('body').getAttribute('data-copied')).toBe(text);
	});
}
