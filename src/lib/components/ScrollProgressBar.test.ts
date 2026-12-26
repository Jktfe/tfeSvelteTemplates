import { render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ScrollProgressBar from './ScrollProgressBar.svelte';

// The bar itself is tested in real browsers: see tests/scroll-progress.spec.ts.
// These cover the script that older browsers use.

function show(supported: boolean, props = {}) {
	vi.stubGlobal('CSS', { supports: () => supported });
	const box = document.createElement('div');
	document.body.append(box);
	const { container, unmount } = render(ScrollProgressBar, { target: box, props });
	return { box, unmount, bar: container.querySelector<HTMLElement>('.bar') ?? box.querySelector<HTMLElement>('.bar')! };
}

function measure(el: Element, scrollTop: number, scrollHeight: number, clientHeight: number) {
	for (const [key, value] of Object.entries({ scrollTop, scrollHeight, clientHeight })) {
		Object.defineProperty(el, key, { value, configurable: true });
	}
}

describe('ScrollProgressBar', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		document.body.replaceChildren();
		for (const key of ['scrollTop', 'scrollHeight', 'clientHeight']) Reflect.deleteProperty(document.documentElement, key);
	});

	it('leaves scrolling to CSS when the browser can do it', () => {
		const listen = vi.spyOn(window, 'addEventListener');
		show(true);
		expect(listen.mock.calls.filter(([type]) => type === 'scroll')).toHaveLength(0);
	});

	it('follows the page in older browsers, and stops listening afterwards', () => {
		const { bar, unmount } = show(false);
		measure(document.documentElement, 500, 1800, 800);
		window.dispatchEvent(new Event('scroll'));
		expect(bar.style.getPropertyValue('--progress')).toBe('0.5');

		const stop = vi.spyOn(window, 'removeEventListener');
		unmount();
		expect(stop.mock.calls.map(([type]) => type)).toEqual(expect.arrayContaining(['scroll', 'resize']));
	});

	it('follows its own box in older browsers', () => {
		const { box, bar } = show(false, { follow: 'box' });
		measure(box, 75, 400, 100);
		window.dispatchEvent(new Event('scroll'));
		expect(bar.style.getPropertyValue('--progress')).toBe('0.25');
	});

	it('stays empty when there is nothing to scroll', () => {
		const { bar } = show(false);
		measure(document.documentElement, 0, 600, 600);
		window.dispatchEvent(new Event('scroll'));
		expect(bar.style.getPropertyValue('--progress')).toBe('0');
	});

	it('is skipped by screen readers', () => {
		expect(show(true).bar).toHaveAttribute('aria-hidden', 'true');
	});
});
