import { expect, test, type Page } from '@playwright/test';

const chart = (page: Page) => page.getByRole('group', { name: 'Your flow chart' });

async function open(page: Page) {
	await page.goto('/textdiagram');
	// Wait until the buttons work.
	await expect(async () => {
		await page.getByRole('button', { name: 'Getting up' }).click();
		await expect(chart(page)).toContainText('Alarm', { timeout: 500 });
	}).toPass();
}

const write = (page: Page, text: string) => page.getByLabel('Change the words').fill(text);

test('draws what you type, and keeps the last drawing while a line is unfinished', async ({ page }) => {
	await open(page);
	await write(page, 'flowchart TD\n A[Hello] --> B[World]');
	await expect(chart(page).locator('svg')).toContainText('World');
	await write(page, 'flowchart TD\n A[Hello] --> B[Wor');
	await expect(chart(page).getByRole('status')).toHaveText("Line 2 doesn't make sense yet.");
	await expect(chart(page).locator('svg')).toContainText('World');
});

test('is there without JavaScript', async ({ browser }) => {
	const page = await browser.newPage({ javaScriptEnabled: false });
	await page.goto('/textdiagram');
	await expect(chart(page).locator('svg')).toContainText('Blame the Sock Goblin');
	await page.close();
});

test('a wide chart runs downwards when there is no room', async ({ page }) => {
	const shape = async () => (await chart(page).locator('svg').boundingBox())!;
	await page.setViewportSize({ width: 320, height: 800 });
	await open(page);
	await write(page, 'flowchart LR\n A[Think of it] --> B[Sketch it] --> C[Build it] --> D[Ship it]');
	await expect.poll(async () => (await shape()).height > (await shape()).width).toBe(true);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('nothing in the words can run code or load a file', async ({ page }) => {
	const outside: string[] = [];
	page.on('request', (request) => request.url().includes('attack.example') && outside.push(request.url()));
	await page.addInitScript(() => Object.assign(window, { alert: () => Object.assign(window, { hacked: true }) }));
	await open(page);
	const attacks = [
		'A["<img src=x onerror=alert(1)>"] --> B["<script>alert(1)</script>"]',
		'A["<svg onload=alert(1)>"] -- "<img src=https://attack.example/1 onerror=alert(1)>" --> B',
		'A --> B\n click A "javascript:alert(1)"',
		'A --> B\n click A href "JaVa\tscript:alert(1)" "tip"',
		'A --> B\n click A href "data:text/html,<script>alert(1)</script>"',
		'A["`[x](javascript:alert(1))`"] --> B',
		'A@{ img: "https://attack.example/a.png", label: "hi" } --> B',
		'A --> B\n style A fill:url(https://attack.example/b.svg#x)',
		'A --> B\n classDef x fill:red;}</style><script>alert(1)</script>\n class A x'
	];
	for (const attack of attacks) {
		await write(page, 'flowchart TD\n A[Safe]');
		await write(page, `flowchart TD\n ${attack}`);
		const found = await chart(page).evaluate((el) => ({
			code: el.querySelectorAll('script, img, image, iframe, foreignObject').length,
			handlers: [...el.querySelectorAll('*')].flatMap((node) => node.getAttributeNames().filter((name) => name.startsWith('on'))),
			links: [...el.querySelectorAll('a')].map((a) => a.getAttribute('href') ?? a.getAttribute('xlink:href')).filter((href) => href && !/^https?:/.test(href))
		}));
		expect(found, attack).toEqual({ code: 0, handlers: [], links: [] });
	}
	expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
	expect(outside).toEqual([]);
});

test('a chart too big for a phone stays readable, and scrolls with the keyboard', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	await open(page);
	await write(page, 'flowchart TD\n A --> B[One quite long step]\n A --> C[Another quite long step]\n A --> D[A third quite long step]');
	const drawing = chart(page).locator('.drawing');
	await expect(drawing).toHaveAttribute('tabindex', '0');
	const shrunk = await drawing.locator('svg').evaluate((svg) => svg.getBoundingClientRect().width / Number(svg.getAttribute('width')));
	expect(shrunk).toBeGreaterThan(0.79);
	await drawing.focus();
	await expect.poll(async () => {
		await page.keyboard.press('ArrowRight', { delay: 100 });
		return drawing.evaluate((el) => el.scrollLeft);
	}).toBeGreaterThan(0);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('a wide chart never stretches the column it sits in', async ({ page }) => {
	await open(page);
	const width = await chart(page).evaluate((el) => {
		const column = document.createElement('div');
		column.style.cssText = 'display: flex; width: 220px';
		el.before(column);
		column.append(el);
		return el.getBoundingClientRect().width;
	});
	expect(width).toBeLessThanOrEqual(220);
	await write(page, 'flowchart TD\n A --> B[One quite long step]\n A --> C[Another quite long step]\n A --> D[A third quite long step]');
	await expect(chart(page).locator('.drawing')).toHaveAttribute('tabindex', '0');
	expect((await chart(page).boundingBox())!.width).toBeLessThanOrEqual(220);
});
