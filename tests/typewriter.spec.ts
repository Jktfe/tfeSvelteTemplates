import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page, n = 0) {
	await page.goto('/typewriter', { waitUntil: 'networkidle' });
	const typewriter = page.locator('.typewriter').nth(n);
	await typewriter.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	return typewriter;
}

/** Starts again, and notes everything the first typewriter shows, and every size its heading has. */
const replay = async (page: Page, time: number) => {
	// Changing the controls may have scrolled the heading away.
	await page.locator('.tw-stage').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	return page.evaluate(
		(time) =>
			new Promise<{ shown: string[]; sizes: string[] }>((done) => {
				[...document.querySelectorAll('button')].find((button) => button.textContent === 'Play again')!.click();
				const shown: string[] = [];
				const sizes = new Set<string>();
				const end = performance.now() + time;
				(function look() {
					const heading = document.querySelector('.tw-stage h3')!;
					const text = [...heading.querySelectorAll('.phrase > :first-child')].map((part) => part.textContent).join('');
					if (shown.at(-1) !== text) shown.push(text);
					const box = heading.getBoundingClientRect();
					sizes.add(`${Math.round(box.width)} x ${Math.round(box.height)}`);
					if (performance.now() < end) requestAnimationFrame(look);
					else done({ shown, sizes: [...sizes] });
				})();
			}),
		time
	);
};

const setPhrases = (page: Page, phrases: string[]) => page.getByLabel('Your phrases').fill(phrases.join('\n'));
const setSlider = (page: Page, name: RegExp, value: number) => page.getByLabel(name).fill(String(value));
const width = (typewriter: Locator, value: string) => typewriter.evaluate((el, value) => (el.closest<HTMLElement>('.tw-stage')!.style.width = value), value);

test('types each phrase and stops on the last, without the page moving', async ({ page }) => {
	const typewriter = await open(page);
	await setPhrases(page, ['sing.', 'learn to juggle seven oranges at once.', 'rest.']);
	await setSlider(page, /Time on each letter/, 20);
	// Long enough to be seen on a busy computer, which draws fewer frames.
	await setSlider(page, /Pause after each phrase/, 250);
	await width(typewriter, '260px');
	const { shown, sizes } = await replay(page, 5000);
	for (const phrase of ['sing.', 'learn to juggle seven oranges at once.']) expect(shown).toContain(phrase);
	expect(shown.at(-1)).toBe('rest.');
	expect(sizes).toHaveLength(1);
	await expect(page.locator('.tw-stage .cursor')).toHaveCount(0);
});

test('words stay on their own line while they are typed', async ({ page }) => {
	const postcard = await open(page, 1);
	const tops = await postcard.evaluate(async (el) => {
		const range = document.createRange();
		const phrase = el.querySelector('.phrase')!;
		// Where the word "perfect" starts, wherever the typed part ends.
		const top = () => {
			let at = phrase.textContent!.indexOf('perfect');
			for (const part of phrase.children) {
				const text = part.firstChild;
				const length = text?.textContent?.length ?? 0;
				if (text && at < length) {
					range.setStart(text, at);
					range.setEnd(text, at + 1);
					return Math.round(range.getBoundingClientRect().top - el.getBoundingClientRect().top);
				}
				at -= length;
			}
		};
		const seen = new Set<number | undefined>();
		const end = performance.now() + 5500;
		while (performance.now() < end) {
			await new Promise(requestAnimationFrame);
			seen.add(top());
		}
		return [...seen];
	});
	expect(tops).toHaveLength(1);
});

test('selecting it takes only the words people can see', async ({ page }) => {
	const typewriter = await open(page);
	const select = () =>
		typewriter.evaluate((el) => {
			getSelection()!.selectAllChildren(el.closest('h3')!);
			const text = getSelection()!.toString().replace(/\s+/g, ' ').trim();
			const shown = [...el.querySelectorAll('.phrase > :first-child')].map((part) => part.textContent).join('');
			getSelection()!.removeAllRanges();
			return [text, `Today I will ${shown}`.trim()];
		});
	await expect(typewriter.locator('.cursor')).toHaveText(/^answer e/);
	const [halfway, shown] = await select();
	expect(halfway).toBe(shown);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	expect((await select())[0]).toBe('Today I will go to the beach.');
});

test('screen readers get every phrase once', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'only Chromium lets a test read the full accessibility tree');
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	const { nodes } = await (await page.context().newCDPSession(page)).send('Accessibility.getFullAXTree');
	for (const phrase of ['answer every email.', 'tidy my desk.', 'go to the beach.']) {
		// The demo's text box has the phrases as well, but that can be edited.
		const spoken = nodes.filter((node) => !node.ignored && !node.properties?.some(({ name }) => name === 'editable'));
		expect(spoken.filter((node) => node.role?.value === 'StaticText' && node.name?.value === phrase)).toHaveLength(1);
	}
});

test('does nothing while it is off screen', async ({ page }) => {
	await open(page);
	await page.getByLabel('Keep going round').check();
	await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
	await page.waitForTimeout(300);
	const changes = await page.evaluate(async () => {
		let count = 0;
		const observer = new MutationObserver((records) => (count += records.length));
		for (const el of document.querySelectorAll('.typewriter')) observer.observe(el, { subtree: true, childList: true, characterData: true });
		await new Promise((done) => setTimeout(done, 1000));
		return count;
	});
	expect(changes).toBe(0);
});

test('the demo has a button that stops it', async ({ page }) => {
	const typewriter = await open(page);
	await page.getByLabel('Keep going round').check();
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await typewriter.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await page.waitForTimeout(500);
	await expect(page.locator('.tw-stage .cursor')).toHaveCount(0);
	await expect(typewriter.locator('.phrase').last().locator(':first-child')).toHaveText('go to the beach.');
	await page.getByRole('button', { name: 'Start', exact: true }).click();
	await typewriter.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await expect(page.locator('.tw-stage .cursor')).toHaveCount(1);
});

test('changing the speeds halfway carries on, and turning loop on later starts it again', async ({ page }) => {
	const typewriter = await open(page);
	const count = () => typewriter.locator('.phrase').first().locator(':first-child').evaluate((el) => el.textContent!.length);
	await setPhrases(page, ['abcdefghijklmnopqrstuvwxyz']);
	await typewriter.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await expect.poll(count).toBeGreaterThan(5);
	// Set directly, because filling them in would scroll the heading away on a phone.
	const slide = (name: RegExp, value: number) =>
		page.getByLabel(name).evaluate((el: HTMLInputElement, value) => {
			el.value = String(value);
			el.dispatchEvent(new Event('input', { bubbles: true }));
		}, value);
	const before = await count();
	await slide(/Time on each letter/, 20);
	await slide(/Pause after each phrase/, 0);
	expect(await count()).toBeGreaterThanOrEqual(before);

	await expect(page.locator('.tw-stage .cursor')).toHaveCount(0, { timeout: 5000 });
	await page.getByLabel('Keep going round').evaluate((el: HTMLElement) => el.click());
	await expect(page.locator('.tw-stage .cursor')).toHaveCount(1);
	await expect.poll(count).toBeLessThan(26);
});

test('people who prefer less motion see the last phrase, and it stays still', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	expect((await replay(page, 1200)).shown).toEqual(['go to the beach.']);
	await expect(page.locator('.typewriter').first()).toHaveCSS('opacity', '1');
});

test('without JavaScript, the last phrase is there', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto('/typewriter');
	const typewriter = page.locator('.typewriter').first();
	await expect(typewriter).toHaveCSS('opacity', '1');
	await expect(typewriter.locator('.phrase').last().locator(':first-child')).toHaveText('go to the beach.');
	await context.close();
});

test('if the script never arrives, the words appear after two seconds', async ({ page }) => {
	await page.route('**/*', (route) => (route.request().resourceType() === 'script' ? route.abort() : route.continue()));
	await page.goto('/typewriter', { waitUntil: 'commit' });
	const typewriter = page.locator('.typewriter').first();
	await expect(typewriter).toHaveCSS('opacity', '0');
	await expect(typewriter).toHaveCSS('opacity', '1', { timeout: 4000 });
});

test('if the script arrives after the words have appeared, it leaves them alone', async ({ page }) => {
	let arrive = () => {};
	const held = new Promise<void>((resolve) => (arrive = resolve));
	await page.route('**/*', async (route) => {
		if (route.request().resourceType() === 'script') await held;
		await route.continue();
	});
	await page.goto('/typewriter', { waitUntil: 'commit' });
	const typewriter = page.locator('.typewriter').first();
	await typewriter.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await expect(typewriter).toHaveCSS('opacity', '0');
	await expect(typewriter).toHaveCSS('opacity', '1', { timeout: 4000 });
	arrive();
	await expect(typewriter).not.toHaveClass(/waiting/, { timeout: 8000 }); // The script has started.
	await page.waitForTimeout(500);
	await expect(typewriter.locator('.phrase').last().locator(':first-child')).toHaveText('go to the beach.');
	await expect(typewriter.locator('.cursor')).toHaveCount(0);
});

test('scrolling down to it never shows the ending first', async ({ page }) => {
	await page.setViewportSize({ width: page.viewportSize()!.width, height: 600 }); // So it starts off screen on a tablet too.
	await page.goto('/typewriter', { waitUntil: 'networkidle' });
	const lengths = await page.evaluate(async () => {
		scrollTo({ top: 0, behavior: 'instant' });
		await new Promise((done) => setTimeout(done, 300));
		const postcard = document.querySelectorAll('.typewriter')[1];
		const typed = postcard.querySelector('.phrase > :first-child')!;
		const lengths = [typed.textContent!.length];
		// Slowly, so there's time to see it with only the top showing.
		const start = scrollY + postcard.getBoundingClientRect().top - innerHeight - 50;
		for (let step = 0; step < 60; step++) {
			scrollTo({ top: start + step * 5, behavior: 'instant' });
			await new Promise(requestAnimationFrame);
			const length = typed.textContent!.length;
			if (length !== lengths.at(-1)) lengths.push(length);
		}
		return lengths;
	});
	expect(lengths.slice(0, 3)).toEqual([0, 1, 2]);
});

test('the cursor never changes the height, at any width', async ({ page }) => {
	const typewriter = await open(page);
	await setPhrases(page, ['answer every email.']);
	await setSlider(page, /Time on each letter/, 20);
	await setSlider(page, /Pause after each phrase/, 3000);
	await typewriter.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await expect(typewriter.locator('.cursor')).toHaveText('answer every email.');
	const jumps = await typewriter.evaluate((el) => {
		const stage = el.closest<HTMLElement>('.tw-stage')!;
		const cursor = el.querySelector('.cursor')!;
		let jumps = 0;
		for (let width = 200; width <= 700; width += 2) {
			stage.style.width = `${width}px`;
			const withCursor = el.parentElement!.getBoundingClientRect().height;
			cursor.classList.remove('cursor');
			if (el.parentElement!.getBoundingClientRect().height !== withCursor) jumps++;
			cursor.classList.add('cursor');
		}
		return jumps;
	});
	expect(jumps).toBe(0);
});

test('a very long word fits a narrow box', async ({ page }) => {
	const typewriter = await open(page);
	await setPhrases(page, ['read Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch.', 'nap.']);
	await width(typewriter, '220px');
	expect(await typewriter.evaluate((el) => el.closest('.tw-stage')!.scrollWidth <= el.closest('.tw-stage')!.clientWidth)).toBe(true);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
