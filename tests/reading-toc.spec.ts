import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, variant?: string, hash = '') {
	await page.goto(`/readingtoc${hash}`, { waitUntil: 'networkidle' });
	if (variant) await page.getByLabel(variant).check();
	return {
		toc: page.locator('.reading-toc'),
		current: page.locator('.reading-toc [aria-current="location"]'),
		link: (name: string) => page.locator('.reading-toc').getByRole('link', { name, exact: true }),
		heading: (name: string) => page.locator('#tea').getByRole('heading', { name, exact: true })
	};
}

const scrollTo = (page: Page, selector: string, by = 0) =>
	page.evaluate(
		([selector, by]) => {
			document.querySelector(selector as string)!.scrollIntoView({ behavior: 'instant' });
			window.scrollBy({ top: by as number, behavior: 'instant' });
		},
		[selector, by]
	);

test('highlights each section as you scroll down, and back up', async ({ page }) => {
	const { toc, current } = await open(page);
	const ids = await toc.getByRole('link').evaluateAll((links) => links.map((a) => a.getAttribute('href')!));
	expect(ids.length).toBeGreaterThan(8);
	for (const id of [...ids, ...ids.toReversed()]) {
		await scrollTo(page, id);
		await expect(current).toHaveAttribute('href', id);
		await expect(current).toHaveCount(1);
	}
});

test('a link goes to its section, Tab carries on from there, and Back returns', async ({ page, browserName }) => {
	const { current, link, heading } = await open(page);
	await scrollTo(page, '.reading-toc');
	const before = await page.evaluate(() => scrollY);
	await link('The waiting').focus();
	await page.keyboard.press('Enter');
	await expect(current).toHaveText('The waiting');
	await expect.poll(async () => Math.round((await heading('The waiting').boundingBox())!.y)).toBe(80);
	expect(new URL(page.url()).hash).toBe('#the-waiting');

	await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
	expect(await page.evaluate(() => !!document.activeElement!.closest('.reading-toc'))).toBe(false);

	await page.goBack();
	await expect.poll(() => page.evaluate((y) => Math.abs(scrollY - y), before)).toBeLessThan(5);
});

test('a shared link opens at its section', async ({ page }) => {
	const { current, heading } = await open(page, undefined, '#milk-last');
	await expect(heading('Milk last')).toBeInViewport();
	await expect(current).toHaveText('Milk last');
});

test('new headings join the list', async ({ page }) => {
	const { link } = await open(page);
	await page.getByRole('button', { name: 'Add a section' }).click();
	await expect(link('What about biscuits?')).toBeAttached();
});

test('the highlight sits exactly behind the current link', async ({ page }) => {
	const { toc, current } = await open(page);
	await scrollTo(page, '#boil-the-water');
	await expect(current).toHaveText('Boil the water');
	await expect
		.poll(() =>
			toc.evaluate((nav) => {
				const link = nav.querySelector<HTMLElement>('[aria-current]')!;
				if (!CSS.supports('anchor-scope: all')) return getComputedStyle(link).backgroundColor !== 'rgba(0, 0, 0, 0)';
				const marker = getComputedStyle(nav.querySelector('ol')!, '::after');
				const list = nav.querySelector('ol')!.getBoundingClientRect();
				const box = link.getBoundingClientRect();
				return (
					Math.abs(parseFloat(marker.top) - (box.top - list.top)) < 1 &&
					Math.abs(parseFloat(marker.height) - box.height) < 1 &&
					Math.abs(parseFloat(marker.width) - box.width) < 1
				);
			})
		)
		.toBe(true);
});

test('the rail stays beside the page, and on a phone it scrolls away', async ({ page }) => {
	const { toc } = await open(page);
	await scrollTo(page, '#the-waiting');
	const box = (await toc.boundingBox())!;
	if (page.viewportSize()!.width >= 768) expect(box.y).toBeCloseTo(80, 0);
	else expect(box.y + box.height).toBeLessThan(80);
});

test('the row stays at the top, and keeps the current link in view', async ({ page }) => {
	const { toc, current } = await open(page, 'Along the top');
	await scrollTo(page, '#milk-last');
	await expect(current).toHaveText('Milk last');
	expect((await toc.boundingBox())!.y).toBeCloseTo(80, 0);
	await expect
		.poll(async () => {
			const [row, link] = [(await toc.boundingBox())!, (await current.boundingBox())!];
			return link.x >= row.x && link.x + link.width <= row.x + row.width;
		})
		.toBe(true);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('the row never covers the section you jump to', async ({ page }) => {
	const { toc, link, heading, current } = await open(page, 'Along the top');
	const boil = heading('Boil the water');
	const gap = async () => {
		const row = (await toc.boundingBox())!;
		return Math.round((await boil.boundingBox())!.y - row.y - row.height);
	};
	await link('Boil the water').click();
	await expect(current).toHaveText('Boil the water');
	await expect.poll(gap).toBe(8);

	const chooseAgain = async () => {
		// Browsers report a new size at the end of the frame it happens in.
		await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
		await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
		await link('Boil the water').evaluate((el: HTMLElement) => el.click());
		await expect.poll(gap).toBe(8);
		await expect(current).toHaveText('Boil the water');
	};

	// Bigger text makes a taller row.
	await page.addStyleTag({ content: '.reading-toc { font-size: 2rem !important }' });
	await chooseAgain();

	// Some pages leave no room for a header, or only at some widths.
	const { width, height } = page.viewportSize()!;
	await page.addStyleTag({
		content: `@media (max-width: ${width - 1}px) { html { scroll-padding-top: 0 !important } }`
	});
	await page.setViewportSize({ width: width - 20, height });
	await chooseAgain();
});

test('the row gives headings back their own scroll margin', async ({ page }) => {
	const { heading } = await open(page);
	const boil = heading('Boil the water');
	await boil.evaluate((el) => (el.style.scrollMarginTop = '12px'));
	await page.getByLabel('Along the top').check();
	await expect(boil).not.toHaveCSS('scroll-margin-top', '12px');
	await page.getByLabel('Beside the page').check();
	await expect(boil).toHaveCSS('scroll-margin-top', '12px');
});

test('copes with an address that has a stray % in it', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	const { toc, current } = await open(page, undefined, '#100%');
	await expect(toc).toBeAttached();
	await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
	await expect(current).toHaveText('Drink it');
	expect(errors).toEqual([]);
});

test('the drawer opens in the corner, and closes on Escape, outside, or a choice', async ({ page }) => {
	const { toc, link, heading } = await open(page, 'In a drawer');
	const button = page.getByRole('button', { name: 'Contents', exact: true });
	await expect(toc).toBeHidden();

	await button.focus();
	await page.keyboard.press('Enter');
	await expect(toc).toBeInViewport({ ratio: 1 });
	await page.keyboard.press('Escape');
	await expect(toc).toBeHidden();
	await expect(button).toBeFocused();

	await button.click();
	await page.mouse.click(5, 300);
	await expect(toc).toBeHidden();

	await button.click();
	await link('Milk first').click();
	await expect(toc).toBeHidden();
	await expect(heading('Milk first')).toBeInViewport();
	await expect.poll(async () => Math.round((await heading('Milk first').boundingBox())!.y)).toBe(80);
});

test('jumps straight there for people who prefer less motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const { link } = await open(page);
	await link('Drink it').hover();
	await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');
});
