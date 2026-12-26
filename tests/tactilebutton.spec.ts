import { expect, test } from '@playwright/test';

test('TactileButton fits between words in a normal paragraph', async ({ page }) => {
	await page.goto('/tactilebutton');
	const button = page.getByRole('button', { name: 'Shockwave Click' });
	// The demo uses flex, which can hide a wrapper that takes a whole line.
	const layout = await button.evaluate((element: HTMLElement) => {
		const wrapper = element.parentElement!;
		const paragraph = document.createElement('p');
		paragraph.style.width = '574px';
		const before = document.createElement('span');
		const after = document.createElement('span');
		before.textContent = 'Press ';
		after.textContent = ' to try it.';
		document.body.append(paragraph);
		paragraph.append(before, wrapper, after);
		return {
			wrapperWidth: wrapper.offsetWidth,
			buttonWidth: element.offsetWidth,
			sameLine: before.offsetTop === after.offsetTop
		};
	});
	expect(layout.wrapperWidth).toBe(layout.buttonWidth);
	expect(layout.sameLine).toBe(true);
});
