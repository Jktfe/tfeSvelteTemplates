import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import CinematicPreloader from './CinematicPreloader.svelte';
import { createRawSnippet } from 'svelte';

const testSnippet = createRawSnippet(() => ({
	render: () => `<div>Main Content</div>`
}));

describe('CinematicPreloader', () => {
	it('renders children', () => {
		const { container } = render(CinematicPreloader, {
			props: { children: testSnippet }
		});
		expect(container.textContent).toContain('Main Content');
	});

	it('accepts custom properties', () => {
		const { container } = render(CinematicPreloader, {
			props: { color: 'rgba(255, 0, 0, 1)', class: 'custom-preloader', children: testSnippet }
		});
		const el = container.querySelector('.cinematic-curtain') as HTMLElement;
		expect(el?.classList.contains('custom-preloader')).toBe(true);
		expect(el?.style.getPropertyValue('--curtain-bg')).toBe('rgba(255, 0, 0, 1)');
	});
});
