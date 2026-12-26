import { expect, test, type Page } from '@playwright/test';

/*
 * Some pages ask "Are you sure?" and call a form's reset off. The first five fields listen for the reset
 * themselves, so they have to wait until the whole page has had its say. The others leave it to
 * Svelte's bind:, which has waited since Svelte 5.62.
 *
 * Every test here presses a real reset button. form.reset() runs things in a different order, and hides the fault.
 */
const fields: {
	name: string;
	path: string;
	field: string;
	/** Words elsewhere on the page that depend on the choice. */
	verdict?: string;
	change: (page: Page) => Promise<unknown>;
}[] = [
	{
		name: 'DatePicker',
		path: '/datepicker',
		field: '.date-picker',
		change: async (page) => {
			await page.locator('#trial .field').click();
			await page.locator('dialog[open]').getByRole('button', { name: /^\D*25 / }).first().click();
		}
	},
	{
		name: 'DateRangePicker',
		path: '/daterangepicker',
		field: '.date-range',
		change: (page) => page.locator('#trial').getByRole('button', { name: /^\D*20 / }).first().click()
	},
	{
		name: 'PinInput',
		path: '/pininput',
		field: 'form .pin-input',
		change: (page) => page.locator('#trial input').first().pressSequentially('MEOW')
	},
	{
		name: 'Combobox',
		path: '/combobox',
		field: 'form.order .combobox',
		change: async (page) => {
			await page.locator('#trial').getByRole('combobox').fill('pesto');
			await page.keyboard.press('Enter');
		}
	},
	{
		name: 'TagInput',
		path: '/taginput',
		field: '.party .tag-input',
		change: async (page) => {
			await page.locator('#trial').getByRole('textbox').fill('A bear');
			await page.keyboard.press('Enter');
		}
	},
	{
		name: 'RatingStars',
		path: '/ratingstars',
		field: 'form .rating-stars',
		verdict: 'form [role="status"]',
		change: (page) => page.locator('#trial label').nth(3).click()
	},
	{
		name: 'Slider',
		path: '/slider',
		field: '.pudding .slider',
		verdict: '.pudding .verdict',
		change: async (page) => {
			await page.locator('#trial').getByRole('slider').focus();
			await page.keyboard.press('End');
		}
	},
	{
		name: 'SegmentedControl',
		path: '/segmentedcontrol',
		field: '.tea .segmented',
		verdict: '.tea .verdict',
		change: (page) => page.locator('#trial label').last().click()
	},
	{
		name: 'FilterChips',
		path: '/filterchips',
		field: '.fc-form fieldset',
		change: (page) => page.locator('#trial label').last().click()
	}
];

for (const { name, path, field, verdict, change } of fields) {
	test(`${name}: a real reset puts it back, unless the page calls it off`, async ({ page }) => {
		await page.clock.setFixedTime(new Date(2026, 5, 10, 12));
		await page.goto(path, { waitUntil: 'networkidle' });
		// A form of its own, with nothing in it but the field and a reset button.
		await page.locator(field).first().evaluate((el) => {
			const form = document.createElement('form');
			form.id = 'trial';
			el.before(form);
			form.append(el);
			form.closest('body')!.append(form); // Out of the demo's own form.
			form.insertAdjacentHTML('beforeend', '<button type="reset" style="position: relative; z-index: 9999">Start over</button>');
		});
		/** What the form would send, and what its boxes and buttons say. */
		const now = () =>
			page.locator('#trial').evaluate(
				(form: HTMLFormElement, verdict) => ({
					sent: [...new FormData(form)].map((pair) => pair.join(' ')),
					shown: [...form.querySelectorAll('input')].map((input) => input.value).join() + form.innerText,
					verdict: verdict && document.querySelector(verdict)!.textContent
				}),
				verdict
			);
		const reset = () => page.getByRole('button', { name: 'Start over' }).click();

		const start = await now();
		await change(page);
		await expect.poll(async () => (await now()).sent).not.toEqual(start.sent);
		await reset();
		await page.waitForTimeout(150); // The browser empties the box first. The component follows a moment later.
		expect(await now()).toEqual(start);

		await change(page);
		await expect.poll(async () => (await now()).sent).not.toEqual(start.sent);
		const changed = await now();
		await page.evaluate(() => addEventListener('reset', (event) => event.preventDefault()));
		await reset();
		await page.waitForTimeout(150);
		const after = await now();
		expect(after.sent).toEqual(changed.sent);
		expect(after.verdict).toEqual(changed.verdict);
	});
}
