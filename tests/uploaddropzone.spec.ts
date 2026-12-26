import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const zone = (page: Page) => page.locator('.upload-dropzone').first();
const input = (page: Page) => zone(page).locator('input');
const rows = (page: Page) => zone(page).getByRole('listitem');
const problems = (page: Page) => zone(page).getByRole('alert');

const file = (name: string, mimeType = 'application/pdf', size = 20) => ({ name, mimeType, buffer: Buffer.alloc(size, 'x') });

/** What the form around the box would send right now. */
const sent = (page: Page) =>
	input(page).evaluate((el: HTMLInputElement) =>
		new FormData(el.form!).getAll(el.name).map((file) => (file as File).name).filter(Boolean)
	);

/** Drops or pastes files that don't exist on this computer. */
const hand = (page: Page, how: 'drop' | 'paste', names: string[], on = 'input', type = 'application/pdf') =>
	zone(page).evaluate(
		(el, { how, names, on, type }) => {
			const data = new DataTransfer();
			for (const name of names) data.items.add(new File(['x'], name, { type }));
			const options = { bubbles: true, cancelable: true };
			const event = how === 'drop' ? new DragEvent('drop', { ...options, dataTransfer: data }) : new ClipboardEvent('paste', { ...options, clipboardData: data });
			// Firefox and WebKit leave the clipboard out of events that a script makes.
			if (how === 'paste' && !(event as ClipboardEvent).clipboardData?.files.length) Object.defineProperty(event, 'clipboardData', { value: data });
			(el.querySelector(on) ?? el).dispatchEvent(event);
			return event.defaultPrevented;
		},
		{ how, names, on, type }
	);

test.beforeEach(async ({ page }) => {
	await page.goto('/uploaddropzone', { waitUntil: 'networkidle' });
});

test('a form sends exactly the files you can see', async ({ page }) => {
	await input(page).setInputFiles([file('one.pdf'), file('two.pdf')]);
	await expect(rows(page)).toHaveCount(2);

	await input(page).setInputFiles(file('three.pdf')); // The browser forgets the first two here.
	await expect.poll(() => sent(page)).toEqual(['one.pdf', 'two.pdf', 'three.pdf']);

	await zone(page).getByRole('button', { name: 'Remove one.pdf' }).click();
	await expect(input(page)).toBeFocused(); // The keyboard has somewhere to go.
	await expect.poll(() => sent(page)).toEqual(['two.pdf', 'three.pdf']);

	await hand(page, 'paste', ['four.pdf']);
	await hand(page, 'drop', ['five.pdf']);
	await input(page).setInputFiles(file('song.mp3', 'audio/mpeg')); // It's refused, so it mustn't be sent.
	await expect(problems(page)).toContainText('We can’t take song.mp3. We take image, .pdf or .docx files.');
	await expect.poll(() => sent(page)).toEqual(['two.pdf', 'three.pdf', 'four.pdf', 'five.pdf']);
	await expect(rows(page)).toHaveCount(4);
});

test('a real form delivers them', async ({ page }) => {
	let body = '';
	await page.route('**/arrives', (route) => {
		body = route.request().postDataBuffer()?.toString() ?? '';
		return route.fulfill({ body: 'Thank you' });
	});
	await input(page).setInputFiles([file('one.pdf'), file('two.pdf')]);
	await zone(page).getByRole('button', { name: 'Remove one.pdf' }).click();
	await hand(page, 'paste', ['three.pdf']);
	await expect(rows(page)).toHaveCount(2);
	await input(page).evaluate((el: HTMLInputElement) => fetch('/arrives', { method: 'POST', body: new FormData(el.form!) }));
	expect([...body.matchAll(/filename="(.+?)"/g)].map((match) => match[1])).toEqual(['two.pdf', 'three.pdf']);
});

test('you can choose the same file again after removing it', async ({ page }) => {
	for (let i = 0; i < 2; i++) {
		await input(page).setInputFiles(file('one.pdf'));
		await expect(rows(page)).toHaveCount(1);
		await zone(page).getByRole('button', { name: 'Remove one.pdf' }).click();
		await expect(rows(page)).toHaveCount(0);
	}
	expect(await sent(page)).toEqual([]);
});

test('it says what is wrong, and what would be all right', async ({ page }) => {
	await input(page).setInputFiles(file('film.pdf', 'application/pdf', 10_000_001));
	await expect(problems(page)).toHaveText('film.pdf is 10.1 MB. The limit is 10 MB.');

	await hand(page, 'drop', ['1.pdf', '2.pdf', '3.pdf', '4.pdf', '5.pdf', '6.pdf', '7.pdf']);
	await expect(problems(page)).toHaveText('That’s 7 files. The limit is 5, so we left out the last 2.');
	await expect(rows(page)).toHaveCount(5);
});

test('a drop on the list counts too, and never opens the file', async ({ page }) => {
	await input(page).setInputFiles(file('one.pdf'));
	expect(await hand(page, 'drop', ['two.pdf'], 'ul')).toBe(true);
	await expect(rows(page)).toHaveCount(2);
});

test('real files and folders, dropped from this computer', async ({ page, browserName }, info) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can drop real files.');
	const [picture, folder] = [info.outputPath('real.pdf'), info.outputPath('Holiday')];
	writeFileSync(picture, 'x');
	mkdirSync(folder);
	await zone(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	const box = (await zone(page).boundingBox())!;
	const session = await page.context().newCDPSession(page);
	for (const type of ['dragEnter', 'dragOver', 'drop'] as const) {
		await session.send('Input.dispatchDragEvent', {
			type,
			x: box.x + box.width / 2,
			y: box.y + 40,
			data: { items: [], files: [picture, folder], dragOperationsMask: 1 }
		});
		if (type === 'dragOver') await expect(zone(page)).toHaveClass(/over/);
	}
	await expect(rows(page)).toHaveText(/real\.pdf/);
	await expect(rows(page)).toHaveCount(1);
	await expect(problems(page)).toHaveText('Holiday is a folder. Open it, and choose the files inside.');
	await expect(zone(page)).not.toHaveClass(/over/);
});

test('Reset empties the list, and a form that needs a file asks for one', async ({ page }) => {
	await input(page).setInputFiles(file('one.pdf'));
	await page.getByRole('button', { name: 'Start again' }).click();
	await expect(rows(page)).toHaveCount(0);
	expect(await input(page).evaluate((el: HTMLInputElement) => el.checkValidity())).toBe(false);
	await hand(page, 'drop', ['two.pdf']);
	await expect.poll(() => input(page).evaluate((el: HTMLInputElement) => el.checkValidity())).toBe(true);
});

test('with maxFiles={1}, a new file takes the place of the old one, unless we can’t take it', async ({ page }) => {
	const one = page.locator('.upload-dropzone').nth(1);
	const box = one.locator('input');
	await box.setInputFiles(file('me.png', 'image/png'));
	await expect(one.getByRole('listitem')).toHaveText(/me\.png/);
	await box.setInputFiles(file('me-again.png', 'image/png'));
	await expect(one.getByRole('listitem')).toHaveText(/me-again\.png/);
	await box.setInputFiles(file('me.mp3', 'audio/mpeg'));
	await expect(one.getByRole('alert')).toContainText('We can’t take me.mp3');
	await expect(one.getByRole('listitem')).toHaveText(/me-again\.png/);
});

test('pressing the box opens the file window, and so does the keyboard', async ({ page }) => {
	const first = page.waitForEvent('filechooser');
	await zone(page).getByText('Your CV, please').click();
	expect((await first).isMultiple()).toBe(true);

	await input(page).focus();
	const second = page.waitForEvent('filechooser');
	await page.keyboard.press('Space');
	await second;
});

test('it fits on a narrow phone with large text and a very long name', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	await page.addStyleTag({ content: 'html { font-size: 200% }' });
	await input(page).setInputFiles(file(`${'final'.repeat(30)}.pdf`));
	await expect(rows(page)).toHaveCount(1);
	expect(await zone(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
	expect((await zone(page).locator('.about').boundingBox())!.width).toBeGreaterThan(150);
});

test('a file chosen before the JavaScript arrives is kept', async ({ page }) => {
	let arrive = () => {};
	const held = new Promise<void>((resolve) => (arrive = resolve));
	await page.route('**/*', async (route) => {
		if (route.request().resourceType() === 'script') await held;
		await route.continue();
	});
	await page.goto('/uploaddropzone', { waitUntil: 'commit' });
	await input(page).setInputFiles(file('early.pdf'));
	await expect(rows(page)).toHaveCount(0); // Nothing is awake yet.
	arrive();
	await expect(rows(page)).toHaveText(/early\.pdf/);
	expect(await sent(page)).toEqual(['early.pdf']);
});

test('a Reset that the page cancels leaves the files alone', async ({ page }) => {
	await input(page).setInputFiles(file('one.pdf'));
	await expect(rows(page)).toHaveCount(1);
	await input(page).evaluate((el: HTMLInputElement) => {
		el.form!.addEventListener('reset', (event) => event.preventDefault());
		el.form!.reset();
	});
	await page.waitForTimeout(200);
	await expect(rows(page)).toHaveCount(1);
});

test('the very same file twice is only listed once', async ({ page }) => {
	await zone(page).evaluate((el) => {
		const same = new File(['x'], 'same.pdf', { type: 'application/pdf' });
		for (let i = 0; i < 2; i++) {
			const event = new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: new DataTransfer() });
			// Browsers copy a file as it's dropped, so hand over the original by hand.
			Object.defineProperty(event, 'dataTransfer', { value: { types: ['Files'], items: [], files: [same, same] } });
			el.dispatchEvent(event);
		}
	});
	await expect(rows(page)).toHaveCount(1);
	await hand(page, 'drop', ['two.pdf']);
	await expect(rows(page)).toHaveCount(2);
});
