import { expect, test, type Page } from '@playwright/test';

const socks = (page: Page) => page.getByRole('button', { name: 'Just socks' });

/** The circle the secret is cut to. */
const circle = (page: Page) => socks(page).locator('.secret').evaluate((el) => getComputedStyle(el).clipPath);

async function open(page: Page) {
	await page.goto('/xraytext', { waitUntil: 'networkidle' });
	await socks(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
}

test('the X-ray drifts by itself', async ({ page }) => {
	await open(page);
	const first = await circle(page);
	await expect.poll(() => circle(page)).not.toBe(first);
});

test('there is always some of the secret in the X-ray', async ({ page }) => {
	await open(page);
	const empty = await page.locator('.xray').evaluateAll((all) =>
		all.flatMap((button) => {
			const secret = button.querySelector<HTMLElement>('.secret')!;
			const letters = document.createRange();
			letters.selectNodeContents(secret);
			const text = letters.getBoundingClientRect();
			const drift = secret.getAnimations()[0];
			drift.pause();
			return Array.from({ length: 21 }, (_, i) => {
				drift.currentTime = (i / 20) * 7000;
				const [, x] = getComputedStyle(secret).clipPath.match(/at (.+?) [\d.]+%/)!;
				// Let the browser work out the sum, such as calc(100% - 57px).
				const ruler = secret.appendChild(document.createElement('i'));
				ruler.style.cssText = `position: absolute; width: ${x}`;
				secret.style.position = 'relative';
				const middle = secret.getBoundingClientRect().left + ruler.getBoundingClientRect().width;
				ruler.remove();
				return middle >= text.left && middle <= text.right;
			}).includes(false)
				? [secret.textContent]
				: [];
		})
	);
	expect(empty).toEqual([]);
});

test('the X-ray goes where you point, then drifts again', async ({ page }) => {
	await open(page);
	const box = (await socks(page).locator('.secret').boundingBox())!;
	await page.mouse.move(box.x + 40, box.y + 30);
	await expect.poll(() => circle(page)).toMatch(/at (39|40|41)(\.\d+)?px (29|30|31)(\.\d+)?px/);
	await page.mouse.move(1, 1);
	const drifting = await circle(page);
	await expect.poll(() => circle(page)).not.toBe(drifting);
});

test('pressing shows everything, and pressing again hides it', async ({ page }) => {
	await open(page);
	await socks(page).click();
	await expect.poll(() => circle(page)).toMatch(/^circle\(100vmax|^circle\(\d{3,}/);
	await socks(page).click();
	await expect.poll(() => circle(page)).not.toMatch(/^circle\(100vmax|^circle\(\d{3,}/);
});

test('with less motion, the X-ray waits in the middle', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	expect(await circle(page)).toContain('at 50% 50%');
	expect(await socks(page).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
});

test('nothing sticks out of a small phone, even with large text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200%; }' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
