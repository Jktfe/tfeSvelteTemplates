import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page) => {
	await page.goto('/countup', { waitUntil: 'networkidle' });
	const numbers = page.locator('.count-up');
	await expect(numbers.first()).not.toHaveClass(/waiting/);
	return numbers;
};
/** The holiday jar. */
const JAR = 4;

test('it counts when you scroll to it, and nothing around it moves', async ({ page }) => {
	const jar = (await open(page)).nth(JAR);
	await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
	const { sizes, shown } = await jar.evaluate(async (el) => {
		const sizes = new Set<number>();
		const shown: string[] = [];
		el.scrollIntoView({ block: 'center', behavior: 'instant' });
		for (let i = 0; i < 40; i++) {
			await new Promise(requestAnimationFrame);
			sizes.add(el.getBoundingClientRect().width);
			shown.push((el.querySelector('.counting') ?? el.firstElementChild!).textContent!);
		}
		return { sizes: [...sizes], shown };
	});
	expect(sizes).toHaveLength(1);
	expect(new Set(shown).size).toBeGreaterThan(5);
	await expect(jar.locator('.counting')).toHaveCount(0, { timeout: 4000 });
	await expect(jar).toHaveText('£12.40');
});

test('it counts again when the number changes', async ({ page }) => {
	const jar = (await open(page)).nth(JAR);
	await jar.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await expect(jar.locator('.counting')).toHaveCount(0, { timeout: 4000 });
	await page.getByRole('button', { name: 'Find £250' }).click();
	await expect(jar.locator('.counting')).toHaveCount(1);
	await expect(jar.locator('.counting')).toHaveCount(0, { timeout: 4000 });
	await expect(jar).toHaveText('£262.40');
});

test('the final number never shows before the count', async ({ page }) => {
	await page.addInitScript(() => {
		const seen: string[] = [];
		Object.assign(window, { seen });
		const look = () => {
			const number = document.querySelector('.count-up');
			if (number && getComputedStyle(number).opacity === '1') seen.push((number.querySelector('.counting') ?? number.firstElementChild)?.textContent ?? '');
			requestAnimationFrame(look);
		};
		look();
	});
	await open(page);
	await page.waitForTimeout(300);
	const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
	expect(seen[0]).toBe('0');
});

test('if the script arrives after the number has appeared, it leaves it alone', async ({ page }) => {
	let arrive = () => {};
	const held = new Promise<void>((resolve) => (arrive = resolve));
	await page.route('**/*', async (route) => {
		if (route.request().resourceType() === 'script') await held;
		await route.continue();
	});
	await page.goto('/countup', { waitUntil: 'commit' });
	const number = page.locator('.count-up').first();
	await number.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await expect(number).toHaveCSS('opacity', '0');
	await expect(number).toHaveCSS('opacity', '1', { timeout: 4000 });
	arrive();
	await expect(number).not.toHaveClass(/waiting/, { timeout: 8000 }); // The script has started.
	await page.waitForTimeout(300);
	await expect(number.locator('.counting')).toHaveCount(0);
});

test('copying and screen readers only get the final number', async ({ page, browserName }) => {
	const jar = (await open(page)).nth(JAR);
	await page.getByLabel(/Time to count/).fill('5000');
	await page.getByRole('button', { name: 'Find £250' }).click();
	await expect(jar.locator('.counting')).toHaveCount(1);
	const copied = await jar.evaluate((el) => {
		getSelection()!.selectAllChildren(el.parentElement!);
		return getSelection()!.toString().trim();
	});
	expect(copied).toBe('£262.40');
	// It keeps its space too. A class called "hidden" would lose it, because Tailwind has one of its own.
	expect((await jar.locator(':first-child').first().boundingBox())!.width).toBeGreaterThan(50);

	if (browserName !== 'chromium') return; // Only Chromium can show us its accessibility tree.
	const client = await page.context().newCDPSession(page);
	const { nodes } = await client.send('Accessibility.getFullAXTree');
	const pounds = nodes.filter((node) => !node.ignored && node.role?.value === 'StaticText' && String(node.name?.value).startsWith('£2')).map((node) => node.name?.value);
	expect(pounds).toEqual(['£262.40']);
});

test('people who prefer less motion see the final numbers at once', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const numbers = await open(page);
	await expect(page.locator('.counting')).toHaveCount(0);
	await page.getByRole('button', { name: 'Find £250' }).click();
	await expect(page.locator('.counting')).toHaveCount(0);
	await expect(numbers.nth(JAR)).toHaveText('£262.40');
});

test('the numbers are there without JavaScript', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/countup');
	await expect(page.locator('.count-up').first()).toHaveText('42,857');
	await expect(page.locator('.count-up').first()).toHaveCSS('opacity', '1');
	await context.close();
});

test('it fits a narrow phone', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	const numbers = await open(page);
	const spills = await numbers.evaluateAll((all) => all.filter((el) => el.getBoundingClientRect().right > el.closest('.cud')!.getBoundingClientRect().right + 1).length);
	expect(spills).toBe(0);
});
