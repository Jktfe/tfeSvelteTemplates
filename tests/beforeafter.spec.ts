import { expect, test, type Page } from '@playwright/test';

const cottage = (page: Page) => page.locator('.before-after').first();
const slider = (page: Page) => cottage(page).getByRole('slider');

async function open(page: Page) {
	await page.goto('/beforeafter', { waitUntil: 'networkidle' });
	await cottage(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	return (await cottage(page).boundingBox())!;
}

/** How far across the picture the line is, and how much is cut off the second picture. Both are from 0 to 100. */
const where = (page: Page) =>
	cottage(page).evaluate((el) => {
		const frame = el.getBoundingClientRect();
		const line = el.querySelector('.line')!.getBoundingClientRect();
		const cut = getComputedStyle(el.querySelector('.after')!).clipPath.match(/([\d.]+)%/)?.[1] ?? '0';
		return { line: Math.round(((line.left + line.width / 2 - frame.left) / frame.width) * 100), cut: Math.round(Number(cut)) };
	});

test('the line stays under the pointer, all the way to both edges', async ({ page }) => {
	const box = await open(page);
	const y = box.y + box.height * 0.8;
	await page.mouse.move(box.x + box.width / 2, y);
	await page.mouse.down();
	for (const across of [30, 75, 99, 1]) {
		await page.mouse.move(box.x + (box.width * across) / 100, y, { steps: 4 });
		const { line, cut } = await where(page);
		expect(Math.abs(line - across)).toBeLessThanOrEqual(1);
		expect(cut).toBe(line);
	}
	await page.mouse.move(box.x - 60, y, { steps: 4 });
	expect((await where(page)).line).toBe(0);
	await page.mouse.up();
	await expect(page.getByText('Very wet. Two stars.')).toBeVisible();
});

test('pressing anywhere brings the line there', async ({ page }) => {
	const box = await open(page);
	await page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.9);
	expect(Math.abs((await where(page)).line - 20)).toBeLessThanOrEqual(1);
});

test('it works from the keyboard, and you can see where you are', async ({ page }) => {
	await open(page);
	await slider(page).focus();
	await page.keyboard.press('ArrowRight');
	expect((await where(page)).line).toBe(51);
	await page.keyboard.press('PageUp');
	expect((await where(page)).line).toBeGreaterThan(55);
	await page.keyboard.press('End');
	expect(await where(page)).toEqual({ line: 100, cut: 100 });
	await page.keyboard.press('Home');
	expect(await where(page)).toEqual({ line: 0, cut: 0 });
	await expect(cottage(page).locator('.line svg')).toHaveCSS('outline-style', 'solid');
});

test('a swipe up on the picture scrolls the page, and leaves the line alone', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can make a real swipe.');
	const box = await open(page);
	const before = await page.evaluate(() => scrollY);
	const session = await page.context().newCDPSession(page);
	await session.send('Input.synthesizeScrollGesture', { x: box.x + box.width * 0.25, y: box.y + box.height * 0.7, yDistance: -200, gestureSourceType: 'touch' });
	expect((await page.evaluate(() => scrollY)) - before).toBeGreaterThan(100);
	expect((await where(page)).line).toBe(50); // It was a scroll, so the line stays where it was.
});

test('in a right-to-left page, the line still follows the pointer', async ({ page }) => {
	await open(page);
	await page.evaluate(() => (document.documentElement.dir = 'rtl'));
	const box = (await cottage(page).boundingBox())!;
	await page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.9);
	expect(Math.abs((await where(page)).line - 20)).toBeLessThanOrEqual(1);
});

test('it fits a small phone with large text, and the labels never meet', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	const [left, right] = await cottage(page).locator('.label').evaluateAll((labels) => labels.map((label) => label.getBoundingClientRect()));
	expect(left.right).toBeLessThanOrEqual(right.left);
});

test('the two pictures in each pair really look different', async ({ page }) => {
	await open(page);
	const differences = await page.locator('.before-after').evaluateAll((frames) =>
		frames.map((frame) => {
			const [a, b] = [...frame.querySelectorAll('img')].map((img) => {
				const canvas = document.createElement('canvas');
				canvas.width = canvas.height = 40;
				const context = canvas.getContext('2d')!;
				context.drawImage(img, 0, 0, 40, 40);
				return context.getImageData(0, 0, 40, 40).data;
			});
			return a.reduce((total, value, i) => total + Math.abs(value - b[i]), 0) / a.length;
		})
	);
	expect(differences).toHaveLength(3);
	for (const difference of differences) expect(difference).toBeGreaterThan(10);
});
