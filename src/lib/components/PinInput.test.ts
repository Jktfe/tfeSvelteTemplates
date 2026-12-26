import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import PinInput from './PinInput.svelte';

const setup = (props = {}) => {
	const { container, rerender } = render(PinInput, { label: 'Code', ...props });
	return { container, rerender, box: container.querySelector('input')! };
};

describe('PinInput', () => {
	it('draws a square for each character, and joins the label to the box', () => {
		const { container, box } = setup({ length: 4, id: 'mine' });
		expect(container.querySelectorAll('.squares span')).toHaveLength(4);
		expect(box.id).toBe('mine');
		expect(container.querySelector('label')!.htmlFor).toBe('mine');
	});

	it('runs onComplete once for each finished code', async () => {
		const onComplete = vi.fn();
		const { box } = setup({ length: 3, onComplete });
		for (const text of ['4', '48', '482', '48', '483']) await fireEvent.input(box, { target: { value: text } });
		expect(onComplete.mock.calls).toEqual([['482'], ['483']]);
	});

	it('waits for a Japanese keyboard to finish', async () => {
		const { box } = setup();
		await fireEvent.input(box, { target: { value: '４' }, isComposing: true });
		expect(box.value).toBe('４');
		await fireEvent.compositionEnd(box);
		expect(box.value).toBe('4');
	});

	it('takes letters only when asked', async () => {
		const digits = setup().box;
		await fireEvent.input(digits, { target: { value: 'a1' } });
		expect(digits.value).toBe('');
		const both = setup({ letters: true }).box;
		await fireEvent.input(both, { target: { value: 'a1' } });
		expect(both.value).toBe('a1');
		expect(both.inputMode).toBe('text');
	});

	it('shows a code set from outside, without running onComplete', async () => {
		const onComplete = vi.fn();
		const { box, rerender } = setup({ onComplete });
		await rerender({ value: '123456' });
		expect(box.value).toBe('123456');
		expect(onComplete).not.toHaveBeenCalled();
	});

	const change = (box: HTMLInputElement, value: string, inputType: string) => fireEvent.input(box, { target: { value }, inputType });

	it('lets people rub out a code that was too long to begin with', async () => {
		const { box } = setup({ length: 4, value: '12345678' });
		for (const text of ['1234567', '123456', '12345']) {
			await change(box, text, 'deleteContentBackward');
			expect(box.value).toBe(text);
		}
		await change(box, '123456', 'insertText');
		expect(box.value).toBe('12345');
	});

	it('keeps a letter out, even when it is typed over some digits', async () => {
		const { box } = setup({ value: '4829' });
		await change(box, '4x9', 'insertText');
		expect(box.value).toBe('4829');
		await change(box, 'x', 'insertText');
		expect(box.value).toBe('4829');
	});

	it('goes back to the start in a form, even if it was added after the page loaded', async () => {
		const form = document.body.appendChild(document.createElement('form'));
		render(PinInput, { target: form, props: { label: 'Code', value: '12' } });
		const box = form.querySelector('input')!;
		form.reset();
		await new Promise((done) => setTimeout(done, 5)); // It waits a moment before going back.
		expect(box.value).toBe('12');
		await change(box, '123', 'insertText');
		form.reset();
		await new Promise((done) => setTimeout(done, 5)); // It waits a moment before going back.
		expect(box.value).toBe('12');
		form.remove();
	});

	it('is empty when a database sends null', async () => {
		const { box } = setup({ value: null });
		expect(box.value).toBe('');
		await change(box, 'x', 'insertText');
		expect(box.value).toBe('');
		await change(box, '4', 'insertText');
		expect(box.value).toBe('4');
	});

	it('goes back to the code it started with when a form is reset', async () => {
		const form = document.body.appendChild(document.createElement('form'));
		const { container } = render(PinInput, { target: form, props: { label: 'Code', value: '12' } });
		const box = container.querySelector('input') ?? form.querySelector('input')!;
		await fireEvent.input(box, { target: { value: '1234' } });
		form.reset();
		await new Promise((done) => setTimeout(done, 5)); // It waits a moment before going back.
		expect(box.value).toBe('12');
		form.remove();
	});
});
