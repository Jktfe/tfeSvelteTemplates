import { render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Typewriter from './Typewriter.svelte';

let scrollTo: (onScreen: boolean) => Promise<void>;

beforeEach(() => {
	vi.useFakeTimers();
	vi.spyOn(Math, 'random').mockReturnValue(0.5); // Perfectly even typing.
	vi.stubGlobal('matchMedia', () => ({ matches: false }));
	vi.stubGlobal(
		'IntersectionObserver',
		class {
			constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
				scrollTo = async (isIntersecting) => {
					callback([{ isIntersecting }]);
					await tick();
				};
			}
			observe() {}
			disconnect() {}
		}
	);
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

const shown = (container: HTMLElement) => [...container.querySelectorAll('.phrase > :first-child')].map((part) => part.textContent).join('');

/** Everything it shows in a stretch of time, in order. */
async function watch(container: HTMLElement, time: number) {
	const seen = [shown(container)];
	for (let i = 0; i < time; i += 5) {
		await vi.advanceTimersByTimeAsync(5);
		if (seen.at(-1) !== shown(container)) seen.push(shown(container));
	}
	return seen;
}

describe('Typewriter typing', () => {
	it('types each phrase, rubs it out, and stops on the last', async () => {
		const { container } = render(Typewriter, { phrases: ['Hi', 'Bye'], typeSpeed: 10, pauseDuration: 50 });
		await scrollTo(true);
		expect(await watch(container, 1000)).toEqual(['', 'H', 'Hi', 'H', '', 'B', 'By', 'Bye']);
		expect(container.querySelector('.cursor')).toBeNull();
		expect(vi.getTimerCount()).toBe(0);
	});

	it('goes round again if it loops', async () => {
		const { container } = render(Typewriter, { phrases: ['A', 'B'], typeSpeed: 10, pauseDuration: 50, loop: true });
		await scrollTo(true);
		expect((await watch(container, 1000)).slice(0, 9)).toEqual(['', 'A', '', 'B', '', 'A', '', 'B', '']);
	});

	it('types a whole emoji at a time', async () => {
		const { container } = render(Typewriter, { phrases: ['👩‍🚀👍🏽'], typeSpeed: 10 });
		await scrollTo(true);
		expect(await watch(container, 200)).toEqual(['', '👩‍🚀', '👩‍🚀👍🏽']);
	});

	it('empties when it leaves the screen, and starts again when it comes back', async () => {
		const { container } = render(Typewriter, { phrases: ['One', 'Two'], typeSpeed: 10 });
		await scrollTo(true);
		await watch(container, 20);
		await scrollTo(false);
		expect(vi.getTimerCount()).toBe(0);
		expect(await watch(container, 500)).toEqual(['']);
		await scrollTo(true);
		expect((await watch(container, 50)).slice(0, 3)).toEqual(['', 'O', 'On']);
	});

	it('starts afresh when the phrases change, even to fewer', async () => {
		const { container, rerender } = render(Typewriter, { phrases: ['One', 'Two', 'Three'], typeSpeed: 10, pauseDuration: 10 });
		await scrollTo(true);
		await watch(container, 200);
		await rerender({ phrases: ['New'] });
		expect(await watch(container, 200)).toEqual(['', 'N', 'Ne', 'New']);
		await rerender({ phrases: [] });
		expect(vi.getTimerCount()).toBe(0);
	});

	it('never shows the ending before it is typed', async () => {
		const { container } = render(Typewriter, { phrases: ['One', 'Two'], typeSpeed: 10 });
		await scrollTo(false);
		expect(shown(container)).toBe('');
		await scrollTo(true);
		expect((await watch(container, 50)).slice(0, 2)).toEqual(['', 'O']);
	});

	it('starts again if loop is turned on after it has finished', async () => {
		const { container, rerender } = render(Typewriter, { phrases: ['A', 'B'], typeSpeed: 10, pauseDuration: 10 });
		await scrollTo(true);
		expect((await watch(container, 500)).at(-1)).toBe('B');
		await rerender({ loop: true });
		expect((await watch(container, 500)).slice(0, 5)).toEqual(['', 'A', '', 'B', '']);
	});

	it('stops at once on the last phrase when paused, and starts again after', async () => {
		const { container, rerender } = render(Typewriter, { phrases: ['One', 'Two'], typeSpeed: 10, loop: true });
		await scrollTo(true);
		await watch(container, 20);
		await rerender({ paused: true });
		expect(await watch(container, 500)).toEqual(['Two']);
		expect(container.querySelector('.cursor')).toBeNull();
		expect(vi.getTimerCount()).toBe(0);
		await rerender({ paused: false });
		expect((await watch(container, 50)).slice(0, 3)).toEqual(['', 'O', 'On']);
	});

	it('finishes the round when loop is turned off', async () => {
		const { container, rerender } = render(Typewriter, { phrases: ['A', 'B'], typeSpeed: 10, pauseDuration: 50, loop: true });
		await scrollTo(true);
		await watch(container, 60);
		await rerender({ loop: false });
		expect((await watch(container, 1000)).at(-1)).toBe('B');
		expect(vi.getTimerCount()).toBe(0);
	});

	it('stays still for people who prefer less motion', async () => {
		vi.stubGlobal('matchMedia', () => ({ matches: true }));
		const { container } = render(Typewriter, { phrases: ['One', 'Two'] });
		await scrollTo(true);
		expect(await watch(container, 1000)).toEqual(['Two']);
	});
});
