import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import ComicReader from './ComicReader.svelte';
import { createRawSnippet } from 'svelte';

const testSnippet = createRawSnippet(() => ({
	render: () => `<div>Comic Content</div>`
}));

describe('ComicReader', () => {
	it('renders the comic viewport', () => {
		const { container } = render(ComicReader, {
			props: { panels: [{ id: 'p1', ariaLabel: 'Panel 1' }], children: testSnippet }
		});
		expect(container.textContent).toContain('Comic Content');
		const viewport = container.querySelector('.comic-reader-viewport');
		expect(viewport?.getAttribute('role')).toBe('application');
	});

	it('accepts custom classes', () => {
		const { container } = render(ComicReader, {
			props: { panels: [], class: 'custom-reader', children: testSnippet }
		});
		const el = container.querySelector('.comic-reader-viewport') as HTMLElement;
		expect(el?.classList.contains('custom-reader')).toBe(true);
	});
});
