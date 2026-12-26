import { render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ScrambledText from './ScrambledText.svelte';

const text = 'The biscuits are behind the flour';
let see: () => void;
let lessMotion = false;

beforeEach(() => {
	lessMotion = false;
	vi.useFakeTimers();
	vi.stubGlobal('matchMedia', () => ({ matches: lessMotion }));
	vi.stubGlobal(
		'IntersectionObserver',
		class {
			constructor(tell: (entries: { isIntersecting: boolean }[]) => void) {
				see = () => tell([{ isIntersecting: true }]);
			}
			observe() {}
			disconnect() {}
		}
	);
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

const sorted = (words: string) => words.split(' ').map((word) => [...word].sort().join(''));

describe('ScrambledText', () => {
	it('waits to be seen, then works itself out from left to right', async () => {
		const button = render(ScrambledText, { text, seconds: 2 }).getByRole('button', { name: text });
		await tick();
		await vi.advanceTimersByTimeAsync(5000);
		expect(button.textContent).not.toBe(text);
		// Every word is made of its own letters.
		expect(sorted(button.textContent!)).toEqual(sorted(text));

		see();
		await vi.advanceTimersByTimeAsync(1000);
		expect(button.textContent!.startsWith('The biscuits')).toBe(true);
		expect(button.querySelector('span:last-child')!.textContent).not.toBe('');
		await vi.advanceTimersByTimeAsync(1100);
		expect(button.textContent).toBe(text);
	});

	it('scrambles again when pressed', async () => {
		const button = render(ScrambledText, { text }).getByRole('button');
		see();
		await vi.advanceTimersByTimeAsync(3100);
		expect(button.textContent).toBe(text);
		button.click();
		await vi.advanceTimersByTimeAsync(200);
		expect(button.textContent).not.toBe(text);
	});

	it('never scrambles for someone who prefers less motion', async () => {
		lessMotion = true;
		const button = render(ScrambledText, { text }).getByRole('button');
		button.click();
		await vi.advanceTimersByTimeAsync(200);
		expect(button.textContent).toBe(text);
	});
});
