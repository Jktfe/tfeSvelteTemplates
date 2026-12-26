/**
 * Fields inside a real <form>: reset puts every value back to where it started, the number box
 * can be emptied, the number buttons add up like the browser does, and read-only and required
 * behave for dropdowns and groups.
 */
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, it, expect, afterEach } from 'vitest';
import { tick } from 'svelte';
import TextField from './TextField.svelte';
import NumberField from './NumberField.svelte';
import RangeField from './RangeField.svelte';
import DateField from './DateField.svelte';
import TimeField from './TimeField.svelte';
import TextareaField from './TextareaField.svelte';
import SelectField from './SelectField.svelte';
import CheckboxField from './CheckboxField.svelte';
import SwitchField from './SwitchField.svelte';
import RadioGroup from './RadioGroup.svelte';
import CheckboxGroup from './CheckboxGroup.svelte';
import ColorField from './ColorField.svelte';

let form: HTMLFormElement;

function mount(Comp: unknown, props: Record<string, unknown>) {
	form = document.body.appendChild(document.createElement('form'));
	return render(Comp as typeof TextField, {
		props: { name: 'f', label: 'Field', ...props } as never,
		target: form
	});
}

async function reset() {
	form.reset();
	await tick();
	await new Promise((later) => setTimeout(later)); // The fields wait a moment too.
	await tick();
}

afterEach(() => form?.remove());

const options = [
	{ value: 'a', label: 'Alpha' },
	{ value: 'b', label: 'Bravo' }
];

describe('form reset goes back to where each field started', () => {
	const typed: [string, unknown, Record<string, unknown>, string, string][] = [
		['TextField', TextField, { value: 'Tabby' }, 'x', 'Tabby'],
		['NumberField', NumberField, { value: 4 }, '9', '4'],
		['RangeField', RangeField, { value: 20, min: 0, max: 60 }, '40', '20'],
		['DateField', DateField, { value: '2026-01-02' }, '2026-05-05', '2026-01-02'],
		['TimeField', TimeField, { value: '18:00' }, '09:30', '18:00'],
		['TextareaField', TextareaField, { value: 'Hi' }, 'Changed', 'Hi'],
		['ColorField', ColorField, { value: '#ff0000' }, '#00ff00', '#ff0000']
	];
	for (const [name, Comp, props, change, start] of typed) {
		it(name, async () => {
			mount(Comp, props);
			const el = form.querySelector(
				name === 'TextareaField' ? 'textarea' : name === 'ColorField' ? 'input[type="color"]' : 'input'
			) as HTMLInputElement;
			await fireEvent.input(el, { target: { value: change } });
			expect(el.value).toBe(change);
			await reset();
			expect(el.value).toBe(start);
			if (name === 'ColorField') expect(new FormData(form).get('f')).toBe(start);
		});
	}

	it('SelectField', async () => {
		mount(SelectField, { value: 'b', options });
		const el = screen.getByRole('combobox') as HTMLSelectElement;
		await fireEvent.change(el, { target: { value: 'a' } });
		await reset();
		expect(el.value).toBe('b');
	});

	for (const [name, Comp] of [
		['CheckboxField', CheckboxField],
		['SwitchField', SwitchField]
	] as const) {
		it(name, async () => {
			mount(Comp, { checked: true });
			const el = form.querySelector('input[type="checkbox"]') as HTMLInputElement;
			await fireEvent.click(el);
			expect(el.checked).toBe(false);
			await reset();
			expect(el.checked).toBe(true);
		});
	}

	it('RadioGroup', async () => {
		mount(RadioGroup, { value: 'b', options });
		const [a, b] = screen.getAllByRole('radio') as HTMLInputElement[];
		await fireEvent.click(a);
		expect(a.checked).toBe(true);
		await reset();
		expect(a.checked).toBe(false);
		expect(b.checked).toBe(true);
	});

	it('CheckboxGroup', async () => {
		mount(CheckboxGroup, { values: ['a'], options });
		const [a, b] = screen.getAllByRole('checkbox') as HTMLInputElement[];
		await fireEvent.click(b);
		expect(b.checked).toBe(true);
		await reset();
		expect(a.checked).toBe(true);
		expect(b.checked).toBe(false);
	});
});

describe('NumberField', () => {
	it('can be emptied, and stays empty', async () => {
		mount(NumberField, { value: 4 });
		const el = form.querySelector('input') as HTMLInputElement;
		await fireEvent.input(el, { target: { value: '' } });
		await tick();
		expect(el.value).toBe('');
	});
});

describe('read-only dropdown', () => {
	it('cannot be changed, and still sends its value', () => {
		mount(SelectField, { value: 'b', options, readonly: true });
		expect(screen.getByRole('combobox')).toBeDisabled();
		const sent = form.querySelector('input[type="hidden"][name="f"]') as HTMLInputElement;
		expect(sent.value).toBe('b');
		expect(screen.getByRole('combobox')).not.toHaveAttribute('name');
	});
});

describe('required on groups', () => {
	it('RadioGroup puts required on each radio', () => {
		mount(RadioGroup, { options, required: true });
		for (const r of screen.getAllByRole('radio')) expect(r).toBeRequired();
	});

	it('CheckboxGroup does not (HTML has no such rule for check boxes; use error)', () => {
		mount(CheckboxGroup, { options, required: true });
		for (const c of screen.getAllByRole('checkbox')) expect(c).not.toBeRequired();
	});
});

describe('a reset the page calls off', () => {
	it('moves neither the check box group nor the colour field', async () => {
		form = document.body.appendChild(document.createElement('form'));
		form.addEventListener('reset', (e) => e.preventDefault());
		render(CheckboxGroup as typeof TextField, {
			props: { name: 'g', label: 'G', options, values: ['a'] } as never,
			target: form
		});
		render(ColorField as typeof TextField, {
			props: { name: 'c', label: 'C', value: '#ff0000' } as never,
			target: form
		});
		const [a, b] = screen.getAllByRole('checkbox') as HTMLInputElement[];
		const colour = form.querySelector('input[type="color"]') as HTMLInputElement;
		await fireEvent.click(b);
		await fireEvent.input(colour, { target: { value: '#00ff00' } });
		// The page cancels the reset, so the browser leaves the boxes alone and the fields must too.
		form.dispatchEvent(new Event('reset', { bubbles: true, cancelable: true }));
		await tick();
		await new Promise((later) => setTimeout(later)); // The fields wait a moment too.
		await tick();
		expect(a.checked).toBe(true);
		expect(b.checked).toBe(true);
		expect(colour.value).toBe('#00ff00');
	});
});

describe('options whose values are numbers', () => {
	const numeric = [
		{ value: 1, label: 'One' },
		{ value: 2, label: 'Two' }
	];

	it('RadioGroup starts on the matching option and hands back text', async () => {
		let got: unknown;
		mount(RadioGroup, { value: '2', options: numeric, oninput: (v: unknown) => (got = v) });
		const [one, two] = screen.getAllByRole('radio') as HTMLInputElement[];
		expect(two.checked).toBe(true);
		await fireEvent.click(one);
		expect(got).toBe('1');
	});

	it('SelectField starts on the matching option and hands back text', async () => {
		let got: unknown;
		mount(SelectField, { value: '2', options: numeric, oninput: (v: unknown) => (got = v) });
		const el = screen.getByRole('combobox') as HTMLSelectElement;
		expect(el.value).toBe('2');
		await fireEvent.change(el, { target: { value: '1' } });
		expect(got).toBe('1');
	});
});
