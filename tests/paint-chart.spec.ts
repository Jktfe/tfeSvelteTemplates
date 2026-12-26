import { expect, test } from '@playwright/test';
import { expectReadable } from './phone-contrast';

test('old links reach a still chart with six distinct samples', async ({ page }) => {
	await page.goto('/topologycolorgrid', { waitUntil: 'networkidle' });
	await expect(page).toHaveURL(/\/paintchart$/);
	await expect(page.locator('.rack button')).toHaveCount(6);
	await expect(page.locator('.chart canvas')).toHaveCount(0);
	await expect(page.locator('.chart button').first()).toHaveCSS('opacity', '1');
});

for (const theme of ['light', 'dark']) {
	test('all three collections fit a 320px phone in ' + theme, async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 800 });
		await page.addInitScript(t => localStorage.setItem('tfe-theme', t), theme);
		await page.goto('/paintchart', { waitUntil: 'networkidle' });
		await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
		for (const name of ['Coast', 'Town', 'Garden']) {
			await page.getByRole('radio', { name }).check();
			const cards = page.locator('.rack button');
			await expect(cards).toHaveCount(6);
			await expectReadable(page.locator('.chart .paint, .chart .name, .chart .hex'));
			expect(await cards.evaluateAll(nodes => {
				const boxes = nodes.map(node => node.getBoundingClientRect());
				return new Set(boxes.map(b => b.left)).size === 2 &&
					boxes.every((b, i) => b.left >= 0 && b.right <= innerWidth &&
						boxes.slice(i + 1).every(c => b.right <= c.left || b.bottom <= c.top));
			})).toBe(true);
		}
		await page.addStyleTag({ content: 'html {font-size:200% !important}' });
		expect(await page.locator('.chart').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
	});
}

test('keyboard and pointer copy the value and keep focus and layout stable', async ({ page }) => {
	await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
		value: { writeText: async (text: string) => { document.body.dataset.clip = text; } }
	}));
	await page.goto('/paintchart', { waitUntil: 'networkidle' });
	const card = page.getByRole('button', { name: /Copy Sea Glass/ });
	await card.focus();
	const before = await card.boundingBox();
	await card.press('Enter');
	await expect(card).toBeFocused();
	const wash = page.locator('.chart .wash');
	await expect(wash).toHaveCSS('background-color', 'rgb(172, 214, 199)');
	await expect(wash).toBeVisible();
	await expect(card).toContainText('Copied');
	await expect(page.locator('body')).toHaveAttribute('data-clip', '#ACD6C7');
	expect(await card.boundingBox()).toEqual(before);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.getByRole('button', { name: /Copy High Tide/ }).click();
	await expect(wash).toHaveCSS('background-color', 'rgb(18, 63, 82)');
	await expect(wash).toBeHidden();
	await expect(page.locator('body')).toHaveAttribute('data-clip', '#123F52');
	await expect(card).not.toContainText('Copied');
	await expect(page.locator('.chart [role=status]')).toContainText('High Tide');
	await expect(page.locator('.chart [role=status]')).toBeEmpty();
});

test('blocked clipboard leaves a selectable value and no false confirmation', async ({ page }) => {
	await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
		value: { writeText: async () => { throw new Error('Denied'); } }
	}));
	await page.goto('/paintchart', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: /Copy Beach Hut/ }).click();
	await expect(page.getByLabel('Hex value to copy')).toHaveValue('#32888A');
	await expect(page.locator('.chart')).not.toContainText('Copied');
	await page.getByRole('radio', { name: 'Town' }).check();
	await expect(page.getByLabel('Hex value to copy')).toHaveCount(0);
});
