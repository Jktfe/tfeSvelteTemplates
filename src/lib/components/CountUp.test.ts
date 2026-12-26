import { render } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CountUp from './CountUp.svelte';

let scrollTo: (onScreen: boolean) => void;
let lessMotion = false;

beforeEach(() => {
	lessMotion = false;
	vi.stubGlobal('matchMedia', () => ({ matches: lessMotion }));
	vi.stubGlobal(
		'IntersectionObserver',
		class {
			constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
				scrollTo = (isIntersecting) => callback([{ isIntersecting }]);
			}
			observe() {}
			disconnect() {}
		}
	);
	// Below the screen until each test scrolls to it.
	vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ top: 5000, bottom: 5020 } as DOMRect);
});
afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

const final = (container: HTMLElement) => container.querySelector('.count-up > :first-child')!.textContent;
const counting = (container: HTMLElement) => container.querySelector('.counting')?.textContent;

describe('CountUp', () => {
	it('waits at the first number, then counts to the last', async () => {
		const { container } = render(CountUp, { value: 1200, from: 5, duration: 50 });
		await vi.waitFor(() => expect(counting(container)).toBe('5'));
		expect(final(container)).toBe('1,200');
		scrollTo(false);
		await new Promise((done) => setTimeout(done, 100));
		expect(counting(container)).toBe('5');
		scrollTo(true);
		await vi.waitFor(() => expect(counting(container)).toBeUndefined());
		expect(final(container)).toBe('1,200');
	});

	it('counts again when the number changes', async () => {
		const { container, rerender } = render(CountUp, { value: 10, duration: 50 });
		scrollTo(true);
		await vi.waitFor(() => expect(counting(container)).toBeUndefined());
		await rerender({ value: 900 });
		expect(final(container)).toBe('900');
		expect(Number(counting(container))).toBeLessThan(900);
		await vi.waitFor(() => expect(counting(container)).toBeUndefined());
	});

	it('leaves a number alone if someone may be reading it already', async () => {
		vi.mocked(Element.prototype.getBoundingClientRect).mockReturnValue({ top: 10, bottom: 30 } as DOMRect);
		vi.spyOn(window, 'getComputedStyle').mockReturnValue({ opacity: '1' } as CSSStyleDeclaration);
		const { container } = render(CountUp, { value: 10 });
		await new Promise((done) => setTimeout(done, 50));
		expect(counting(container)).toBeUndefined();
	});

	it('never counts for people who prefer less motion', async () => {
		lessMotion = true;
		const { container, rerender } = render(CountUp, { value: 10 });
		expect(counting(container)).toBeUndefined();
		await rerender({ value: 20 });
		await vi.waitFor(() => expect(counting(container)).toBeUndefined());
		expect(final(container)).toBe('20');
	});

	it.each([
		[{ value: 99.9 }, '99.9', '0.0'],
		[{ value: 1200, format: { style: 'currency', currency: 'GBP' } as const }, '£1,200.00', '£0.00'],
		[{ value: 0.998, format: { style: 'percent', maximumFractionDigits: 1 } as const }, '99.8%', '0.0%'],
		[{ value: 1500000, format: { notation: 'compact' } as const }, '1.5m', '0.0'],
		[{ value: 1234.5, locale: 'de-DE' }, '1.234,5', '0,0'],
		[{ value: -40 }, '-40', '0']
	])('writes %o with the same decimals all the way', async (props, last, first) => {
		const { container } = render(CountUp, props);
		await vi.waitFor(() => expect(counting(container)).toBe(first));
		expect(final(container)).toBe(last);
	});
});
