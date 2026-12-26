import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import Tiptoe from './Tiptoe.svelte';

describe('Tiptoe', () => {
	it('is read out once, in whole words', () => {
		const { container } = render(Tiptoe, { text: "Who's there?" });
		expect(container.querySelector('.spoken')!.textContent).toBe("Who's there?");
		const hidden = container.querySelector('[aria-hidden="true"]')!;
		expect(hidden.textContent!.trim()).toBe("Who's there?");
		expect(hidden.querySelectorAll('.letter')).toHaveLength(container.querySelectorAll('.letter').length);
	});

	it('keeps letters with their word, and counts them in order', () => {
		const { container } = render(Tiptoe, { text: ' Who  is it? ' });
		expect([...container.querySelectorAll('.word')].map((word) => word.textContent)).toEqual(['Who', 'is', 'it?']);
		const order = [...container.querySelectorAll<HTMLElement>('.letter')].map((letter) => letter.style.getPropertyValue('--i'));
		expect(order).toEqual(['0', '1', '2', '3', '4', '5', '6', '7']);
	});

	it('keeps each emoji whole', () => {
		const { container } = render(Tiptoe, { text: 'Hi👋🏽 👨‍👩‍👧' });
		expect([...container.querySelectorAll('.letter')].map((letter) => letter.textContent)).toEqual(['H', 'i', '👋🏽', '👨‍👩‍👧']);
	});

	it('copes with no text', () => {
		const { container } = render(Tiptoe, { text: '' });
		expect(container.querySelectorAll('.letter')).toHaveLength(0);
	});
});
