import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import WaveText from './WaveText.svelte';

const letters = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>('.letter')];

describe('WaveText', () => {
	it('gives screen readers the words once, as ordinary text', () => {
		const { container } = render(WaveText, { text: 'Making waves' });
		expect(container.querySelector('.words')!.textContent).toBe('Making waves');
		expect(container.querySelector('.letters')!.getAttribute('aria-hidden')).toBe('true');
	});

	it('counts the space, so the wave runs on from word to word', () => {
		const { container } = render(WaveText, { text: 'Hi you' });
		expect(letters(container).map((el) => el.textContent + el.style.getPropertyValue('--place'))).toEqual(['H0', 'i1', 'y3', 'o4', 'u5']);
	});

	it('keeps each emoji and accent whole', () => {
		const { container } = render(WaveText, { text: '👩‍🚀 cafe\u0301' });
		expect(letters(container).map((el) => el.textContent)).toEqual(['👩‍🚀', 'c', 'a', 'f', 'e\u0301']);
	});

	it('only keeps moving when told to', async () => {
		const { container, rerender } = render(WaveText, { text: 'Hi' });
		const wave = container.querySelector('.wave')!;
		expect(wave.classList.contains('playing')).toBe(false);
		await rerender({ playing: true });
		expect(wave.classList.contains('playing')).toBe(true);
	});

	it('copes with no words', () => {
		const { container } = render(WaveText, { text: '' });
		expect(letters(container)).toHaveLength(0);
	});
});
