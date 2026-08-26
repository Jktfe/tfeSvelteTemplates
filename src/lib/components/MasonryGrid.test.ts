import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import MasonryGrid from './MasonryGrid.svelte';
import { createRawSnippet } from 'svelte';

const testSnippet = createRawSnippet(() => ({
	render: () => `<div><div class="item">Item 1</div><div class="item">Item 2</div></div>`
}));

describe('MasonryGrid', () => {
	it('renders children with correct CSS variables', () => {
		const { container } = render(MasonryGrid, {
			props: { columns: 4, gap: '2rem', children: testSnippet }
		});
		
		const grid = container.querySelector('.masonry-grid') as HTMLElement;
		expect(grid).not.toBeNull();
		expect(grid.style.getPropertyValue('--masonry-cols')).toBe('4');
		expect(grid.style.getPropertyValue('--masonry-gap')).toBe('2rem');
		expect(grid.textContent).toContain('Item 1');
		expect(grid.textContent).toContain('Item 2');
	});

	it('accepts custom classes', () => {
		const { container } = render(MasonryGrid, {
			props: { class: 'custom-grid', children: testSnippet }
		});
		
		const grid = container.querySelector('.masonry-grid');
		expect(grid?.classList.contains('custom-grid')).toBe(true);
	});
});
