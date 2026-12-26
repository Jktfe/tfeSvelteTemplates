import { describe, expect, it } from 'vitest';

const components = import.meta.glob<string>('./components/**/*.svelte', {
	query: '?raw',
	import: 'default',
	eager: true
});

// Vite 8's production build rewrites light-dark(). It needs to see the words
// "color-scheme: light dark", or the built app loses the colours. See docs/THEMING.md.
describe('light and dark colours survive a production build', () => {
	const themed = Object.entries(components).filter(([, source]) => source.includes('light-dark('));

	it.each(themed)('%s', (_path, source) => {
		expect(source).toMatch(/color-scheme:\s*light dark/);
		expect(source).not.toMatch(/color-scheme:\s*var\(/);
	});
});
