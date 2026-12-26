import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page) => {
	await page.goto('/splitflap', { waitUntil: 'networkidle' });
	return page.locator('.board');
};

/** What a board shows, and what it should show. */
const read = (page: Page, index: number) =>
	page.locator('.board').nth(index).evaluate((board) => ({
		shown: [...board.querySelectorAll('.flap')].map((flap) => flap.querySelector('text')!.textContent).join(''),
		value: board.querySelector('.words')!.textContent!
	}));

test('the clock keeps up, and the train arrives', async ({ page }) => {
	await open(page);
	await page.getByRole('button', { name: 'Next train' }).click();
	expect((await read(page, 2)).shown).not.toBe('THE MOON ');
	await expect.poll(async () => (await read(page, 2)).shown, { timeout: 3000 }).toBe('THE MOON ');

	const right = await page.locator('.board').nth(3).evaluate(async (board) => {
		let right = 0;
		for (let i = 0; i < 50; i++) {
			const shown = [...board.querySelectorAll('.flap')].map((flap) => flap.querySelector('text')!.textContent).join('');
			if (shown === board.querySelector('.words')!.textContent) right++;
			await new Promise((done) => setTimeout(done, 40));
		}
		return right;
	});
	expect(right).toBeGreaterThan(25);
});

test('the words never vanish while the page loads', async ({ page }) => {
	await page.addInitScript(() => {
		const seen = new Set<string>();
		Object.assign(window, { seen });
		const look = () => {
			const board = document.querySelectorAll('.board')[2];
			if (board) seen.add([...board.querySelectorAll('.flap')].map((flap) => flap.querySelector('text')?.textContent).join(''));
			requestAnimationFrame(look);
		};
		look();
	});
	await open(page);
	await page.waitForTimeout(500);
	expect(await page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen])).toEqual(['PARIS    ']);
});

test('every flap fits in its box, even on a narrow phone', async ({ page }) => {
	const boards = await open(page);
	for (const width of [page.viewportSize()!.width, 320]) {
		await page.setViewportSize({ width, height: 800 });
		const gaps = await boards.evaluateAll((all) =>
			all.map((board) => board.parentElement!.getBoundingClientRect().right - [...board.querySelectorAll('.flap')].at(-1)!.getBoundingClientRect().right)
		);
		expect(gaps).toHaveLength(6);
		expect(Math.min(...gaps)).toBeGreaterThan(-1);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
	}
});

test('larger text makes the letters bigger on a small phone, not smaller', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	const boards = await open(page);
	const time = boards.first().locator('.flap').first();
	const before = (await time.boundingBox())!.width;
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	await expect.poll(async () => (await time.boundingBox())!.width).toBeGreaterThan(before);
	const cutOff = await page.locator('.sfd-board dt').evaluateAll((labels) => labels.filter((label) => label.scrollWidth > label.clientWidth + 1).length);
	expect(cutOff).toBe(0);
});

test('the board stays the same size while it flips', async ({ page }) => {
	const boards = await open(page);
	await boards.nth(2).evaluate((board) => board.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await page.getByRole('button', { name: 'Next train' }).evaluate((button: HTMLElement) => button.click());
	const sizes = await boards.nth(2).evaluate(async (board) => {
		const sizes = new Set<string>();
		for (let i = 0; i < 40; i++) {
			const { width, height } = board.getBoundingClientRect();
			sizes.add(`${width}x${height}`);
			await new Promise(requestAnimationFrame);
		}
		return [...sizes];
	});
	expect(sizes).toHaveLength(1);
});

test('copying takes the words once', async ({ page }) => {
	const boards = await open(page);
	const copied = await boards.nth(2).evaluate((board) => {
		getSelection()!.selectAllChildren(board.parentElement!);
		return getSelection()!.toString().trim();
	});
	expect(copied).toBe('PARIS');
});

test('screen readers get the words, and no interruptions', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can show us its accessibility tree.');
	await open(page);
	await expect(page.locator('.board [aria-live], .board [role=status]')).toHaveCount(0);
	const client = await page.context().newCDPSession(page);
	const { nodes } = await client.send('Accessibility.getFullAXTree');
	const words = nodes.filter((node) => !node.ignored && node.role?.value === 'StaticText').map((node) => String(node.name?.value).trim());
	expect(words.filter((word) => word === 'PARIS')).toHaveLength(1);
	expect(words).not.toContain('P');
});

test('people who prefer less motion see the new words at once', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	await page.getByRole('button', { name: 'Next train' }).click();
	expect((await read(page, 2)).shown).toBe('THE MOON ');
	await expect(page.locator('.falling')).toHaveCount(0);
});

test('the words are there without JavaScript', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/splitflap');
	await expect(page.locator('.board').nth(2).locator('.flap').first()).toBeVisible();
	await expect(page.locator('.board').nth(2).locator('.words')).toHaveText('PARIS');
	await context.close();
});

test('the home page board fits, and flips to what you type', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.getByRole('textbox', { name: /flip the board/ }).fill('ABCDEFGHIJ');
	await expect.poll(async () => (await read(page, 0)).shown, { timeout: 4000 }).toBe('ABCDEFGHIJ');
	const overflow = await page.locator('.board').first().evaluate((board) => {
		const last = [...board.querySelectorAll('.flap')].at(-1)!.getBoundingClientRect();
		return last.right - board.closest('.t-stage__flap-board')!.getBoundingClientRect().right;
	});
	expect(overflow).toBeLessThan(1);
});

test('the home page board flips once by itself', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	await expect.poll(async () => (await read(page, 0)).shown, { timeout: 5000 }).toBe('ZERO DEPS ');
	await page.waitForTimeout(2000);
	expect((await read(page, 0)).shown).toBe('ZERO DEPS ');
});

test('the home page board waits for anyone who is already typing', async ({ page }) => {
	await page.clock.install(); // Holds the page's timers still, so a slow computer can't beat us to it.
	await page.goto('/', { waitUntil: 'networkidle' });
	const field = page.getByRole('textbox', { name: /flip the board/ });
	await field.focus();
	await page.clock.runFor(3000);
	await expect(field).toHaveValue('SVELTE 5');
});

test('the home page board stays still for people who prefer less motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.waitForTimeout(2500);
	expect((await read(page, 0)).shown).toBe('SVELTE 5  ');
});
