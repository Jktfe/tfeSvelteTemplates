import { expect, test } from '@playwright/test';

test('dragging in the square paints the door, and black keeps its hue', async ({ page }) => {
	await page.goto('/colorpicker', { waitUntil: 'networkidle' });
	const door = page.locator('.door path');
	const square = page.locator('.cp-square');
	const hue = page.getByRole('slider', { name: 'Hue' });
	await square.scrollIntoViewIfNeeded();
	const box = (await square.boundingBox())!;
	const blue = await hue.inputValue();

	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	// Past the corner: as strong and as bright as this hue goes.
	await page.mouse.move(box.x + box.width + 40, box.y - 40);
	await expect(door).toHaveAttribute('fill', /^#00[0-9a-f]{2}ff$/);
	// Past the bottom edge: black, with the hue where it was.
	await page.mouse.move(box.x + box.width / 2, box.y + box.height + 60);
	await page.mouse.up();
	await expect(door).toHaveAttribute('fill', '#000000');
	expect(await hue.inputValue()).toBe(blue);
});

test('each thing keeps its own paint', async ({ page }) => {
	await page.goto('/colorpicker', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'The frame' }).click();
	await page.getByRole('button', { name: 'Select colour #ec4899' }).click();
	await expect(page.locator('.frame path')).toHaveAttribute('fill', '#ec4899');
	await expect(page.locator('.door path')).toHaveAttribute('fill', '#3d5a80');
});

test('nothing pokes out of the picker at 320px', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.goto('/colorpicker', { waitUntil: 'networkidle' });
	const outside = await page.locator('.cp-demo-stage .cp').evaluate((picker) => {
		const edge = picker.getBoundingClientRect().right;
		return [...picker.querySelectorAll('*')].filter((part) => part.getBoundingClientRect().right > edge + 1).map((part) => part.className);
	});
	expect(outside).toEqual([]);
});

test('a right-click on the square changes nothing', async ({ page }) => {
	await page.goto('/colorpicker', { waitUntil: 'networkidle' });
	await page.locator('.cp-square').click({ button: 'right', position: { x: 20, y: 20 } });
	await expect(page.locator('.cp-demo-state code')).toHaveText('#3d5a80');
});

test('the picture does not claim a colour the door may not be', async ({ page }) => {
	await page.goto('/colorpicker', { waitUntil: 'networkidle' });
	await expect(page.getByRole('img', { name: /front door/ })).not.toHaveAccessibleName(/blue/i);
});
