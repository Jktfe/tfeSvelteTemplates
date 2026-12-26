import { expect, test, type Page } from '@playwright/test';
import { expectReadable } from './phone-contrast';

const open = (page: Page) => page.goto('/accordion', { waitUntil: 'networkidle' });
const all = (page: Page, where: string) => page.locator(`${where} details`);
const opened = (page: Page, where: string) => all(page, where).evaluateAll((list) => list.map((d) => (d as HTMLDetailsElement).open));

test('opening one closes the others, and leaves the other accordions alone', async ({ page }) => {
	await open(page);
	const [lonely, , , lunch] = await page.locator('.keeper summary').all();
	await lonely.click();
	await expect(page.locator('.keeper').getByText('Not since the seagull.')).toBeVisible();
	await lunch.click();
	await expect.poll(() => opened(page, '.keeper')).toEqual([false, false, false, true, false]);
	expect(await opened(page, '.packing')).toEqual([true, false, false]);
	expect(await opened(page, '.booking')).toEqual([true, false]);
	await lunch.click();
	await expect.poll(() => opened(page, '.keeper')).toEqual([false, false, false, false, false]);
});

test('several can be open with multiple', async ({ page }) => {
	await open(page);
	await page.getByText('For the seagull').click();
	await expect.poll(() => opened(page, '.packing')).toEqual([true, false, true]);
});

test('Enter and Space open and close it', async ({ page }) => {
	await open(page);
	await page.locator('.keeper summary').first().focus();
	await page.keyboard.press('Enter');
	await expect.poll(() => opened(page, '.keeper')).toEqual([true, false, false, false, false]);
	await page.keyboard.press('Space');
	await expect.poll(() => opened(page, '.keeper')).toEqual([false, false, false, false, false]);
});

test('a link to something inside a closed one opens it', async ({ page }) => {
	await open(page);
	await page.getByRole('link', { name: 'under “For the dark”' }).click();
	await expect.poll(() => opened(page, '.packing')).toEqual([true, true, false]);
	await expect(page.locator('#torch')).toBeInViewport();
});

test('a form that can’t be sent opens the one with the empty box, and goes to it', async ({ page }) => {
	await open(page);
	const [name, chips] = [page.getByLabel('Your name'), page.getByLabel('How many')];
	const send = page.getByRole('button', { name: 'Book a night' });

	// Both are empty, so stay with the one they can see.
	await send.click();
	expect(await opened(page, '.booking')).toEqual([true, false]);
	await name.fill('Moira');
	await send.click();
	await expect.poll(() => opened(page, '.booking')).toEqual([false, true]);
	await expect(chips).toBeFocused();
	await chips.fill('a dozen');
	await send.click();
	await expect(page.locator('.booking [role=status]')).toContainText('Booked for Moira.');
});

/** Presses the first question, and writes down how tall it is until it stops. */
const heights = (page: Page) =>
	page.locator('.keeper details').first().evaluate(async (el) => {
		const seen = new Set<number>();
		el.querySelector('summary')!.click();
		for (const start = performance.now(); performance.now() - start < 600; ) {
			await new Promise(requestAnimationFrame);
			seen.add(Math.round(el.getBoundingClientRect().height));
		}
		return seen.size;
	});

test('it opens smoothly, or straight away for people who’d like less movement', async ({ page }) => {
	await open(page);
	expect(await heights(page)).toBeGreaterThan(4);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	expect(await heights(page)).toBe(1);
});

test('a long answer closing above leaves the question they pressed where it was', async ({ page }) => {
	await open(page);
	const [first, second] = await page.locator('.keeper summary').all();
	await page.locator('.keeper .answer').first().evaluate((el) => (el.style.height = '2000px'));
	await first.click();
	await page.waitForTimeout(400);
	await second.evaluate((el) => window.scrollTo(0, scrollY + el.getBoundingClientRect().top - 300));
	const top = async () => Math.round((await second.boundingBox())!.y);
	const before = await top();
	await second.click();
	await page.waitForTimeout(400);
	expect(Math.abs((await top()) - before)).toBeLessThan(2);
});

test('a menu can pop out of an answer, but nothing sticks out while it’s sliding', async ({ page }) => {
	await open(page);
	const answer = page.locator('.keeper .answer').first();
	await answer.evaluate((el) => {
		el.style.position = 'relative';
		el.insertAdjacentHTML('beforeend', '<button class="menu" style="position: absolute; top: 100%; height: 100px; background: white">Toast</button>');
	});
	const sliding = await page.locator('.keeper details').first().evaluate(async (el) => {
		const row = () => Math.round(el.getBoundingClientRect().height);
		const seen: [number, string][] = [];
		el.querySelector('summary')!.click();
		for (const start = performance.now(); performance.now() - start < 600; ) {
			await new Promise(requestAnimationFrame);
			seen.push([row(), getComputedStyle(el.querySelector('.fold')!).overflowY]);
		}
		return seen.filter(([tall]) => tall < row()).map(([, overflow]) => overflow);
	});
	expect(sliding.length).toBeGreaterThan(3);
	expect(new Set(sliding)).toEqual(new Set(['hidden']));

	// What's really there, near the bottom of it and well outside the answer?
	// (Playwright's own click would scroll a cut-off menu into sight, which a person can't.)
	const there = await page.locator('.menu').evaluate((el) => {
		el.closest('details')!.scrollIntoView({ block: 'center', behavior: 'instant' });
		const { left, bottom } = el.getBoundingClientRect();
		return document.elementFromPoint(left + 10, bottom - 10)?.className;
	});
	expect(there).toContain('menu');
});

test('it works without JavaScript', async ({ browser, baseURL }) => {
	const page = await (await browser.newContext({ javaScriptEnabled: false, baseURL })).newPage();
	await page.goto('/accordion');
	await page.locator('.keeper summary').first().click();
	await expect(page.locator('.keeper').getByText('Not since the seagull.')).toBeVisible();
	await page.context().close();
});

test('one that’s opened before the JavaScript arrives stays open', async ({ page }) => {
	let letItIn = () => {};
	const wait = new Promise<void>((resolve) => (letItIn = resolve));
	await page.route(/\.(js|ts|svelte)(\?|$)|@vite|@id|node_modules/, async (route) => {
		await wait;
		await route.continue();
	});
	await page.goto('/accordion', { waitUntil: 'commit' });
	await page.locator('.keeper summary').first().click();
	await expect.poll(() => opened(page, '.keeper')).toEqual([true, false, false, false, false]);
	letItIn();
	// The form only answers once the JavaScript is here.
	await expect(async () => {
		await page.getByLabel('Your name').fill('');
		await page.getByRole('button', { name: 'Book a night' }).click();
		await page.getByLabel('Your name').fill('Moira');
		await page.getByRole('button', { name: 'Book a night' }).click();
		expect(await opened(page, '.booking')).toEqual([false, true]);
	}).toPass();
	expect(await opened(page, '.keeper')).toEqual([true, false, false, false, false]);
});

test('in an older browser, everything can still be read', async ({ page }) => {
	// Take away what it wouldn't know: the shared name, and the part of <details> that grows.
	await page.route(/Accordion\.svelte/, async (route) => {
		const reply = await route.fetch();
		await route.fulfill({ response: reply, body: (await reply.text()).replaceAll('::details-content', '::not-a-thing') });
	});
	await open(page);
	await page.locator('.keeper details').evaluateAll((list) => list.forEach((d) => d.removeAttribute('name')));
	for (const text of ['Is it lonely?', 'What’s for lunch?']) await page.locator('.keeper').getByText(text).click();
	await expect(page.locator('.keeper').getByText('Not since the seagull.')).toBeVisible();
	await expect(page.locator('.keeper').getByText('Please ask the seagull.')).toBeVisible();
});

test('a long question wraps beside the arrow', async ({ page }) => {
	await open(page);
	const { words, box, lines } = await page.locator('.keeper summary').nth(2).evaluate((el) => {
		const h = el.querySelector('h3')!;
		return { words: h.getBoundingClientRect().right, box: el.getBoundingClientRect().right, lines: h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight) };
	});
	expect(lines).toBeGreaterThan(1.5);
	expect(box - words).toBeGreaterThan(24); // Room for the arrow.
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const theme of ['light', 'dark']) {
	test(`the words can be read in ${theme}`, async ({ page }) => {
		await page.addInitScript((t) => localStorage.setItem('tfe-theme', t), theme);
		await open(page);
		await page.locator('.keeper summary').first().click();
		await expectReadable(page.locator('.keeper h3').first());
		await expectReadable(page.locator('.keeper').getByText('Not since the seagull.'));
	});
}
