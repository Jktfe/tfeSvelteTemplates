import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page) => {
	await page.goto('/cookiebanner', { waitUntil: 'networkidle' });
	const banner = page.getByRole('region', { name: 'Cookie consent' });
	await expect(banner).toBeVisible();
	return {
		banner,
		accept: banner.getByRole('button', { name: 'Accept All' }),
		reject: banner.getByRole('button', { name: 'Reject All' })
	};
};
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tfe-cookie-consent')!));

test('yes and no look the same, and take the same room', async ({ page }) => {
	const { accept, reject } = await open(page);
	const look = (button: typeof accept) =>
		button.evaluate((element) => {
			const { color, backgroundColor, borderColor, fontSize, fontWeight, width, height } = getComputedStyle(element);
			return { color, backgroundColor, borderColor, fontSize, fontWeight, width, height };
		});
	expect(await look(accept)).toEqual(await look(reject));
	const [yes, no] = [(await accept.boundingBox())!, (await reject.boundingBox())!];
	expect(yes.y).toBe(no.y);
	expect(yes.height).toBeGreaterThanOrEqual(44);
});

test('a page’s own button styles leave it alone', async ({ page }) => {
	const { accept } = await open(page);
	const before = await accept.boundingBox();
	await page.addStyleTag({ content: '.btn, .btn-primary { display: none; letter-spacing: 1em }' });
	expect(await accept.boundingBox()).toEqual(before);
});

test('its colours can be set from around it', async ({ page }) => {
	const { banner, accept } = await open(page);
	await page.addStyleTag({ content: ':root { --cookies-background: rgb(1, 2, 3); --cookies-text: rgb(250, 251, 252); --cookies-accent: rgb(200, 220, 240) }' });
	await expect(banner).toHaveCSS('background-color', 'rgb(1, 2, 3)');
	await expect(banner).toHaveCSS('color', 'rgb(250, 251, 252)');
	await expect(accept).toHaveCSS('background-color', 'rgb(200, 220, 240)');
});

test('you can choose for yourself with the keyboard', async ({ page }) => {
	const { banner } = await open(page);
	await banner.getByText('Manage Preferences').focus();
	await page.keyboard.press('Enter');
	const analytics = banner.getByRole('checkbox', { name: 'Analytics' });
	await expect(analytics).not.toBeChecked();
	await expect(banner.getByRole('checkbox', { name: 'Essential' })).toBeDisabled();
	await analytics.focus();
	await page.keyboard.press('Space');
	await banner.getByRole('button', { name: 'Save Preferences' }).focus();
	await page.keyboard.press('Enter');
	await expect(banner).toHaveCount(0);
	expect(await saved(page)).toEqual({ essential: true, analytics: true, marketing: false });
	await page.reload({ waitUntil: 'networkidle' });
	await expect(banner).toHaveCount(0);
});

test('on a low screen it scrolls inside itself, and every button can be reached', async ({ page }) => {
	const { banner, accept } = await open(page);
	// Take it out of its pretend shop, so it sticks to the window as it would on your page.
	await banner.evaluate((element) => document.body.append(element));
	await page.setViewportSize({ width: 640, height: 300 });
	await banner.getByText('Manage Preferences').click();
	const box = (await banner.boundingBox())!;
	expect(box.y).toBeGreaterThanOrEqual(0);
	expect(box.y + box.height).toBeLessThanOrEqual(300);
	await accept.scrollIntoViewIfNeeded();
	await expect(accept).toBeInViewport({ ratio: 1 });
});

test('the tick boxes are white, so they can be read on a dark banner or a light one', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark' });
	const { banner } = await open(page);
	await banner.getByText('Manage Preferences').click();
	await expect(banner.getByRole('checkbox', { name: 'Analytics' })).toHaveCSS('color-scheme', 'light');
});
