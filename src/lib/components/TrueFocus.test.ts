import { fireEvent, render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import TrueFocus from './TrueFocus.svelte';

// The movement is tested in real browsers: tests/true-focus.spec.ts

describe('TrueFocus', () => {
	it('reads as an ordinary phrase, however it was spaced', () => {
		const { container } = render(TrueFocus, { text: '  Look a\n little   closer ' });
		expect(container.textContent!.trim().replace(/\s+/g, ' ')).toBe('Look a little closer');
	});

	it('starts sharp, so the phrase can be read before JavaScript loads', () => {
		const { container } = render(TrueFocus, { text: 'Look closer' });
		expect(container.querySelector('.whole')).toBeTruthy();
		expect(container.querySelector('.focused')).toBeNull();
	});

	it('adds nothing to the Tab order', () => {
		const { container } = render(TrueFocus, { text: 'Look closer' });
		expect(container.querySelectorAll('[tabindex], button, [role="button"]')).toHaveLength(0);
	});

	it('forgets which word was pointed at when the words change', async () => {
		const { container, rerender } = render(TrueFocus, { text: 'New words arrive' });
		await fireEvent.pointerEnter(container.querySelectorAll('.word')[2]);
		expect(container.querySelector('.focused')!.textContent).toBe('arrive');
		await rerender({ text: 'New' });
		expect(container.querySelector('.whole')).toBeTruthy();
		await rerender({ text: 'Three words again' });
		expect(container.querySelector('.focused')).toBeNull();
	});

	it('copes with no words', () => {
		const { container } = render(TrueFocus, { text: '' });
		expect(container.textContent!.trim()).toBe('');
	});
});
