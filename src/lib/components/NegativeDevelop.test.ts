import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/svelte';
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
