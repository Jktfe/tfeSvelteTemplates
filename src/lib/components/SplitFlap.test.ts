import { render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SplitFlap, { route } from './SplitFlap.svelte';

describe('route', () => {
	it('flips through every letter on a short trip', () => {
		expect(route('A', 'D')).toEqual(['B', 'C', 'D']);
	});

	it('goes round the end of the reel', () => {
		expect(route('/', 'A')).toEqual([' ', 'A']);
	});

	it('keeps digits among digits, so 9 to 0 is one flip', () => {
		expect(route('9', '0')).toEqual(['0']);
		expect(route('5', '2')).toEqual(['6', '7', '8', '9', '0', '1', '2']);
	});

	it('skips ahead on a long trip, and still arrives', () => {
		const letters = route('N', ' ');
		expect(letters).toHaveLength(12);
		expect(letters.at(-1)).toBe(' ');
	});

	it('takes one flip to a letter that is not on the reel', () => {
		expect(route('A', 'É')).toEqual(['É']);
		expect(route('🚂', 'A')).toEqual(['A']);
	});
});

describe('SplitFlap', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.stubGlobal('matchMedia', () => ({ matches: false }));
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
	});

	/** The first half in each flap is the top of the letter it shows now. */
	const board = (container: HTMLElement) => [...container.querySelectorAll('.flap')].map((flap) => flap.querySelector('text')!.textContent).join('');

	it('shows the words straight away, without flipping', async () => {
		const { container } = render(SplitFlap, { value: 'Paris' });
		expect(board(container)).toBe('PARIS');
		await vi.advanceTimersByTimeAsync(1000);
		expect(board(container)).toBe('PARIS');
		expect(container.querySelector('.falling')).toBeNull();
		expect(vi.getTimerCount()).toBe(0);
	});

	it('flips one letter at a time, rippling along, then stops', async () => {
		const { container, rerender } = render(SplitFlap, { value: 'AA', flipTime: 100 });
		await rerender({ value: 'CC' });
		const seen = [board(container)];
		for (let i = 0; i < 4; i++) {
			await vi.advanceTimersByTimeAsync(100);
			await tick();
			seen.push(board(container));
		}
		expect(seen).toEqual(['AA', 'BA', 'CB', 'CC', 'CC']);
		expect(vi.getTimerCount()).toBe(0);
	});

	it('carries on from the letters showing when the words change halfway', async () => {
		const { container, rerender } = render(SplitFlap, { value: 'A', flipTime: 100 });
		await rerender({ value: 'Z' });
		await vi.advanceTimersByTimeAsync(100);
		const halfway = board(container);
		expect(halfway).not.toBe('A');
		await rerender({ value: 'A' });
		expect(board(container)).toBe(halfway);
		await vi.advanceTimersByTimeAsync(3000);
		expect(board(container)).toBe('A');
	});

	it('copes with longer, shorter and empty words', async () => {
		const { container, rerender } = render(SplitFlap, { value: 'AB' });
		for (const value of ['ABCD', 'A', '', '👩‍🚀 GO']) {
			await rerender({ value });
			await vi.advanceTimersByTimeAsync(3000);
			expect(board(container)).toBe(value);
		}
		expect(container.querySelectorAll('.flap')).toHaveLength(4); // The astronaut is one letter.
	});

	it('changes at once for people who prefer less motion', async () => {
		vi.stubGlobal('matchMedia', () => ({ matches: true }));
		const { container, rerender } = render(SplitFlap, { value: 'PARIS' });
		await rerender({ value: 'ROME' });
		expect(board(container)).toBe('ROME');
		expect(vi.getTimerCount()).toBe(0);
	});

	it('leaves nothing running when it goes', async () => {
		const { rerender, unmount } = render(SplitFlap, { value: 'A' });
		await rerender({ value: 'Z' });
		expect(vi.getTimerCount()).toBe(1);
		unmount();
		expect(vi.getTimerCount()).toBe(0);
	});
});
