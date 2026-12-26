import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import TactileButton from './TactileButton.svelte';
import { createRawSnippet } from 'svelte';

const children = createRawSnippet(() => ({ render: () => '<span>Clap</span>' }));

function buttonExample(disabled = false) {
	const onclick = vi.fn();
	const { container } = render(TactileButton, { props: { onclick, disabled, children } });
	return { onclick, button: container.querySelector('button')!, filter: container.querySelector('filter')! };
}

describe('TactileButton', () => {
	it('handles a plain native click without submitting a form', () => {
		const { button, onclick } = buttonExample();
		expect(button.textContent).toContain('Clap');
		expect(button.type).toBe('button');
		button.click();
		expect(onclick).toHaveBeenCalledTimes(1);
	});

	it('only activates on click after a pointer or keyboard press', async () => {
		const { button, onclick } = buttonExample();
		await fireEvent.pointerDown(button);
		await fireEvent.pointerUp(button);
		expect(onclick).not.toHaveBeenCalled();
		await fireEvent.click(button);
		await fireEvent.keyDown(button, { key: 'Enter' });
		await fireEvent.click(button);
		await fireEvent.keyUp(button, { key: 'Enter' });
		expect(onclick).toHaveBeenCalledTimes(2);
	});

	it('ignores clicks when disabled', () => {
		const { button, onclick } = buttonExample(true);
		expect(button.disabled).toBe(true);
		button.click();
		expect(onclick).not.toHaveBeenCalled();
	});

	it('gives each button a separate ripple', () => {
		const first = buttonExample();
		const second = buttonExample();
		expect(first.filter.id).not.toBe(second.filter.id);
		for (const { button, filter } of [first, second]) {
			expect(button.style.getPropertyValue('--ripple')).toBe(`url(#${filter.id})`);
		}
	});
});
