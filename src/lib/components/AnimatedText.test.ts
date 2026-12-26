import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import AnimatedText from './AnimatedText.svelte';

const size = (container: HTMLElement) => parseFloat(container.querySelector('svg')!.style.fontSize);

describe('AnimatedText', () => {
	it('is one button, named after both phrases', () => {
		const { container } = render(AnimatedText, { text: 'Hello', swapText: 'Goodbye' });
		expect(screen.getByRole('button', { name: 'Hello — Goodbye' }).getAttribute('aria-pressed')).toBe('false');
		expect(container.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
	});

	it('swaps when pressed, and swaps back', async () => {
		render(AnimatedText, { text: 'Hello', swapText: 'Goodbye' });
		const button = screen.getByRole('button');
		await userEvent.click(button);
		expect(button.getAttribute('aria-pressed')).toBe('true');
		await userEvent.click(button);
		expect(button.getAttribute('aria-pressed')).toBe('false');
	});

	it('shrinks to fit the longer phrase, whichever it is', () => {
		const long = 'A much, much longer phrase than the other one';
		const first = size(render(AnimatedText, { text: long, swapText: 'Hi' }).container);
		const second = size(render(AnimatedText, { text: 'Hi', swapText: long }).container);
		const short = size(render(AnimatedText, { text: 'Hi', swapText: 'Yo' }).container);
		expect(first).toBe(second);
		expect(first).toBeLessThan(short);
	});

	it('sits on the curve it is given', () => {
		const { container } = render(AnimatedText, { text: 'Hi', swapText: 'Yo', path: 'M0 50H100', viewBox: '0 0 100 60' });
		expect(container.querySelector('path')!.getAttribute('d')).toBe('M0 50H100');
		expect(container.querySelector('svg')!.getAttribute('viewBox')).toBe('0 0 100 60');
	});
});
