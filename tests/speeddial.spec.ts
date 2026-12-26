import { expect, test, type Locator } from '@playwright/test';

test('SpeedDial keeps the action mounted until a pointer click selects it', async ({ page, hasTouch, browserName }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/speeddial', { waitUntil: 'networkidle' }); // Pressed any sooner, nothing's listening yet.
	const composer = page.getByRole('region', { name: 'New message' });
	const attach = composer.getByRole('button', { name: 'Attach', exact: true });
	const photo = composer.getByRole('button', { name: 'Photo', exact: true });
	const document = composer.getByRole('button', { name: 'Document', exact: true });
	const link = composer.getByRole('button', { name: 'Link', exact: true });
	const remove = composer.getByRole('button', { name: 'Remove harbour.jpg' });
	const press = (button: Locator) => hasTouch ? button.tap() : button.click();

	await press(attach);
	await expect(photo).toBeVisible();
	await press(photo);
	await expect(remove).toBeVisible();
	await expect(attach).toBeFocused();
	await expect(attach).toHaveAttribute('aria-expanded', 'false');
	await press(remove);
	await expect(composer.getByText('No attachments yet.')).toBeVisible();

	await press(attach);
	await expect(photo).toBeVisible();
	await press(attach);
	await expect(attach).toHaveAttribute('aria-expanded', 'false');

	await press(attach);
	await expect(photo).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(attach).toHaveAttribute('aria-expanded', 'false');
	await expect(attach).toBeFocused();

	await page.keyboard.press('Enter');
	// With Safari’s default keyboard settings, Option+Tab includes buttons.
	const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
	for (const action of [photo, document, link]) {
		await page.keyboard.press(tab);
		await expect(action).toBeFocused();
	}
	await page.keyboard.press(tab);
	await expect(attach).toHaveAttribute('aria-expanded', 'false');
	await expect(attach).not.toBeFocused();
});
