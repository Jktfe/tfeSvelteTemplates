import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/taginput', { waitUntil: 'networkidle' });
	const lunch = page.locator('.lunch');
	return { lunch, box: lunch.getByRole('textbox', { name: 'What’s in the sandwich?' }), why: lunch.getByRole('status') };
}
const tags = (place: Locator) => place.locator('.tag-input li').allInnerTexts().then((all) => all.map((text) => text.trim()));

/** Pastes as a browser would. Playwright can't use a real clipboard in every browser. */
const paste = (box: Locator, text: string) =>
	box.evaluate((el, text) => {
		const clipboardData = new DataTransfer();
		clipboardData.setData('text', text);
		const event = new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true });
		if (!event.clipboardData?.getData('text')) Object.defineProperty(event, 'clipboardData', { value: clipboardData });
		el.dispatchEvent(event);
	}, text);

test('it says why where everybody can see, and stops as soon as the words change', async ({ page }) => {
	const { lunch, box, why } = await open(page);
	await box.fill('cheese');
	await box.press('Enter');
	await expect(why).toHaveText('You’ve already got “cheese”.');
	expect((await why.boundingBox())!.width).toBeGreaterThan(100);
	await expect(box).toHaveValue('cheese, ');
	await box.pressSequentially('ham'); // The cheese is still there, so the reason is too.
	await expect(why).toContainText('already got');
	for (let i = 0; i < 6; i++) await box.press('Backspace');
	await expect(box).toHaveValue('chees');
	await expect(why).toHaveText('');
	await box.fill('Pineapple');
	await box.press('Enter');
	await expect(why).toContainText('We’ve talked about this');
	expect(await tags(lunch)).toEqual(['Cheese', 'Tomato']);
});

test('a comma adds a tag, even from a phone that never says which key was pressed', async ({ page }) => {
	const { lunch, box } = await open(page);
	await box.focus();
	await box.evaluate((el: HTMLInputElement) => {
		for (const data of ['egg', ',']) {
			el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Unidentified', bubbles: true }));
			el.value += data;
			el.dispatchEvent(new InputEvent('input', { data, inputType: 'insertText', bubbles: true }));
		}
	});
	await expect.poll(() => tags(lunch)).toEqual(['Cheese', 'Tomato', 'egg']);
	await expect(box).toHaveValue('');
});

for (const [how, typing] of [
	['commas', 'tomato,cheese,jam,'],
	['commas and spaces', 'tomato, cheese, jam, '],
	['Enter', 'tomato\ncheese\njam\n']
]) {
	test(`typing a list quickly with ${how} never glues words to refused ones`, async ({ page }) => {
		const { lunch, box, why } = await open(page);
		await box.focus();
		await page.keyboard.type(typing);
		await expect.poll(() => tags(lunch)).toEqual(['Cheese', 'Tomato', 'jam']);
		expect((await box.inputValue()).split(',').map((word) => word.trim()).filter(Boolean)).toEqual(['tomato', 'cheese']);
		await expect(why).toContainText('already got');
	});
}

test('holding Backspace to clear a word leaves the tags alone', async ({ page }) => {
	const { lunch, box } = await open(page);
	await box.pressSequentially('egg');
	for (let i = 0; i < 9; i++) await page.keyboard.down('Backspace');
	await page.keyboard.up('Backspace');
	await expect(box).toHaveValue('');
	expect(await tags(lunch)).toEqual(['Cheese', 'Tomato']);
});

test('Backspace in an empty box puts the last tag back as words', async ({ page }) => {
	const { lunch, box } = await open(page);
	await box.press('Backspace');
	await expect(box).toHaveValue('Tomato');
	expect(await tags(lunch)).toEqual(['Cheese']);
	await box.press('Enter');
	expect(await tags(lunch)).toEqual(['Cheese', 'Tomato']);
});

test('pasting a list adds them all, keeps what was typed, and keeps what was refused', async ({ page }) => {
	const { lunch, box, why } = await open(page);
	await box.pressSequentially('ham');
	await paste(box, 'egg, pineapple\nonion\n');
	await expect.poll(() => tags(lunch)).toEqual(['Cheese', 'Tomato', 'ham', 'egg', 'onion']);
	await expect(box).toHaveValue('pineapple, ');
	await expect(why).toContainText('talked about this');
});

test('Enter while choosing a Japanese word does not add it yet', async ({ page }) => {
	const { lunch, box } = await open(page);
	await box.fill('たまご');
	for (const how of [{ isComposing: true }, { keyCode: 229 }]) {
		await box.dispatchEvent('keydown', { key: 'Enter', ...how });
	}
	expect(await tags(lunch)).toEqual(['Cheese', 'Tomato']);
	await box.press('Enter');
	expect(await tags(lunch)).toEqual(['Cheese', 'Tomato', 'たまご']);
});

test('the keyboard keeps its place when it is full, and when a tag goes', async ({ page }) => {
	const { lunch, box, why } = await open(page);
	await paste(box, 'a, b, c, d, e, f, g, h, i');
	await box.fill('j');
	await box.press('Enter');
	await expect(why).toHaveText('That’s all 12.');
	await expect(box).toBeFocused();
	await box.fill('k');
	await box.press('Enter');
	await expect(why).toContainText('Take one out first');

	await lunch.getByRole('button', { name: 'Remove Tomato' }).press('Enter');
	await expect(lunch.getByRole('button', { name: 'Remove a', exact: true })).toBeFocused();
	await lunch.getByRole('button', { name: 'Remove j', exact: true }).press('Enter');
	await expect(lunch.getByRole('button', { name: 'Remove i', exact: true })).toBeFocused();
});

test('removing the only tag goes to the box', async ({ page }) => {
	await open(page);
	const party = page.locator('.party');
	await party.getByRole('button', { name: 'Remove The cat next door' }).press('Enter');
	await expect(party.getByRole('textbox')).toBeFocused();
});

test('pressing the space between tags goes to the box', async ({ page }) => {
	const { lunch, box } = await open(page);
	const tag = (await lunch.locator('li').first().boundingBox())!;
	await page.mouse.click(tag.x + tag.width + 3, tag.y + tag.height / 2);
	await expect(box).toBeFocused();
});

test('selecting words with the mouse, and letting go outside, does not add them', async ({ page }) => {
	const { lunch, box } = await open(page);
	await box.fill('jam and honey');
	const { x, y, width, height } = (await box.boundingBox())!;
	await page.mouse.move(x + 6, y + height / 2);
	await page.mouse.down();
	await page.mouse.move(x + Math.min(90, width - 5), y + height + 22, { steps: 5 });
	await page.mouse.up();
	await expect(box).toHaveValue('jam and honey');
	expect(await tags(lunch)).toEqual(['Cheese', 'Tomato']);
	// Pressing somewhere else afterwards still does.
	await page.locator('.hint').click();
	await expect.poll(() => tags(lunch)).toEqual(['Cheese', 'Tomato', 'jam and honey']);
});

test('holding Enter on a remove button takes one tag, not the ones after it', async ({ page }) => {
	const { lunch, box } = await open(page);
	await paste(box, 'egg, ham');
	await lunch.getByRole('button', { name: 'Remove Cheese' }).focus();
	for (let i = 0; i < 4; i++) await page.keyboard.down('Enter');
	await page.keyboard.up('Enter');
	expect(await tags(lunch)).toEqual(['Tomato', 'egg', 'ham']);
});

test('Save works straight from a half-typed word, even if the new tag moves the button', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	await open(page);
	const party = page.locator('.party');
	const box = party.getByRole('textbox');
	const save = party.getByRole('button', { name: 'Send the invitations' });
	await box.fill('Everybody from the very noisy flat upstairs');
	await save.scrollIntoViewIfNeeded();
	const before = (await save.boundingBox())!.y;
	await save.click();
	await expect(party.locator('output')).toHaveText('Sent to: The cat next door + Everybody from the very noisy flat upstairs');
	expect((await save.boundingBox())!.y).toBeGreaterThan(before); // It did move, so this tested something.
});

test('Enter adds words, and sends the form from an empty box', async ({ page }) => {
	await open(page);
	const party = page.locator('.party');
	const box = party.getByRole('textbox');
	await box.fill('A bear');
	await box.press('Enter');
	await expect(party.locator('output')).toHaveText('Nobody has been invited yet.');
	await box.press('Enter');
	await expect(party.locator('output')).toHaveText('Sent to: The cat next door + A bear');
});

test('a refused word stays in the box when people leave, with its reason', async ({ page }) => {
	const { box, why } = await open(page);
	await box.fill('Pineapple');
	await box.press('Tab');
	await expect(box).toHaveValue('Pineapple, ');
	await expect(why).toContainText('talked about this');
	await box.fill('A sandwich');
	await page.locator('.hint').click();
	await expect(box).toHaveValue('A sandwich, ');
	await expect(why).toContainText('Where does it end');
});

test('a very long tag wraps, and nothing sticks out of a small phone', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	const { lunch, box } = await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200% }' });
	await box.fill('Averyveryverylongcheeseindeed');
	await box.press('Enter');
	const field = (await lunch.locator('.field').boundingBox())!;
	for (const tag of await lunch.locator('li').all()) {
		const { x, width } = (await tag.boundingBox())!;
		expect(x + width).toBeLessThanOrEqual(field.x + field.width);
	}
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('the remove buttons are big enough for a thumb', async ({ page, isMobile }) => {
	test.skip(!isMobile, 'This needs a touch screen.');
	const { lunch } = await open(page);
	const { width, height } = (await lunch.getByRole('button').first().boundingBox())!;
	expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
});

test('a reset puts the tags back, unless somebody cancels it', async ({ page }) => {
	await open(page);
	const party = page.locator('.party');
	const box = party.getByRole('textbox');
	const reset = () => party.evaluate((form: HTMLFormElement) => form.reset());
	const start = await tags(party);
	await box.fill('A bear');
	await box.press('Enter');
	await box.fill('Half a wo');
	await reset();
	await expect.poll(() => tags(party)).toEqual(start);
	await expect(box).toHaveValue('');

	await box.fill('A bear');
	await box.press('Enter');
	await party.evaluate((form) => form.addEventListener('reset', (event) => event.preventDefault()));
	await reset();
	await page.waitForTimeout(100);
	expect(await tags(party)).toEqual([...start, 'A bear']);
});

test('holding Enter adds the tag, and does not send the form', async ({ page }) => {
	await open(page);
	const party = page.locator('.party');
	await party.getByRole('textbox').fill('A bear');
	for (let i = 0; i < 4; i++) await page.keyboard.down('Enter');
	await page.keyboard.up('Enter');
	expect(await tags(party)).toContain('A bear');
	await expect(party.locator('output')).toHaveText('Nobody has been invited yet.');
});
