import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import ScrollShadows from './ScrollShadows.svelte';
import { createRawSnippet } from 'svelte';

const testSnippet = createRawSnippet(() => ({
	render: () => `<div>Test Content</div>`
}));

describe('ScrollShadows', () => {
	it('renders vertical shadows by default', () => {
		const { container } = render(ScrollShadows, {
			props: { children: testSnippet }
		});
		const el = container.querySelector('.scroll-shadows-container');
		expect(el?.classList.contains('dir-vertical')).toBe(true);
	});

	it('renders horizontal shadows when specified', () => {
		const { container } = render(ScrollShadows, {
			props: { direction: 'horizontal', children: testSnippet }
		});
		const el = container.querySelector('.scroll-shadows-container');
		expect(el?.classList.contains('dir-horizontal')).toBe(true);
	});

	it('accepts custom shadow properties', () => {
		const { container } = render(ScrollShadows, {
			props: { shadowColor: 'rgba(255,0,0,0.5)', shadowSize: '4rem', children: testSnippet }
		});
		const el = container.querySelector('.scroll-shadows-container') as HTMLElement;
		expect(el?.style.getPropertyValue('--shadow-color')).toBe('rgba(255,0,0,0.5)');
		expect(el?.style.getPropertyValue('--shadow-size')).toBe('4rem');
	});
});
