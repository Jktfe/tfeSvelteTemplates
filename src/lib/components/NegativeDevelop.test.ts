import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import NegativeDevelop from './NegativeDevelop.svelte';

describe('NegativeDevelop', () => {
	it('renders an image with the provided src and alt', () => {
		const { container } = render(NegativeDevelop, {
			props: { src: '/test.jpg', alt: 'A test image' }
		});
		const img = container.querySelector('img');
		expect(img?.getAttribute('src')).toBe('/test.jpg');
		expect(img?.getAttribute('alt')).toBe('A test image');
	});

	it('accepts custom duration and classes', () => {
		const { container } = render(NegativeDevelop, {
			props: { src: '/test.jpg', alt: 'Test', duration: 4000, class: 'my-custom-class' }
		});
		const el = container.querySelector('.negative-wrapper') as HTMLElement;
		expect(el?.classList.contains('my-custom-class')).toBe(true);
		expect(el?.style.getPropertyValue('--dev-duration')).toBe('4000ms');
	});
});

describe('NegativeDevelop visibility', () => {
	afterEach(() => vi.unstubAllGlobals());

	function photo() {
		let notify: (entries: Partial<IntersectionObserverEntry>[]) => void;
		const disconnect = vi.fn();
		vi.stubGlobal('IntersectionObserver', class {
			constructor(callback: typeof notify) { notify = callback; }
			observe() { return; }
			disconnect = disconnect;
		});
		const view = render(NegativeDevelop, { props: { src: '/pier.jpg', alt: 'Gulls' } });
		return {
			...view,
			image: view.container.querySelector('img')!,
			see: (intersectionRatio = 1) => notify([{ isIntersecting: true, intersectionRatio }]),
			disconnect
		};
	}

	it('develops a slow photo even if it entered view before loading', async () => {
		const { image, see, disconnect } = photo();
		see();
		expect(disconnect).toHaveBeenCalled();
		expect(image.classList.contains('developed')).toBe(false);
		await fireEvent.load(image);
		expect(image.classList.contains('developed')).toBe(true);
	});

	it('waits for the visibility threshold when loading finishes first', async () => {
		const { image, see } = photo();
		await fireEvent.load(image);
		see(0.1);
		await Promise.resolve();
		expect(image.classList.contains('developed')).toBe(false);
		see(0.2);
		await Promise.resolve();
		expect(image.classList.contains('developed')).toBe(true);
	});

	it('clears the placeholder on failure and disconnects on removal', async () => {
		const { image, container, unmount, disconnect } = photo();
		await fireEvent.error(image);
		expect(container.querySelector('.placeholder')).toBeNull();
		unmount();
		expect(disconnect).toHaveBeenCalled();
	});
});
