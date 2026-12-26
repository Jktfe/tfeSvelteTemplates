import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { expect, it } from 'vitest';
import PortfolioPhotographer from './PortfolioPhotographer.svelte';

// The lens and the colours need a real browser, so they're tested in tests/portfolio-photographer.spec.ts.
const photos = [
	{ src: '/beach.jpg', alt: 'A sandy beach' },
	{ src: '/forest.jpg', alt: 'A path through tall trees', shape: '4 / 5' }
];

it('shows every photo with its description, and your own words', () => {
	const children = createRawSnippet(() => ({ render: () => '<h1>Out of shot</h1>' }));
	render(PortfolioPhotographer, { photos, children, label: 'Holidays' });
	expect(screen.getByRole('region', { name: 'Holidays' })).toBeInTheDocument();
	expect(screen.getAllByRole('img').map((img) => img.getAttribute('alt'))).toEqual(['A sandy beach', 'A path through tall trees']);
	expect(screen.getByRole('heading', { level: 1, name: 'Out of shot' })).toBeInTheDocument();
});

it('works without any words, or any photos', () => {
	const { container } = render(PortfolioPhotographer, { photos: [] });
	expect(container.querySelector('.tfe-portfolio-words')).toBeNull();
	expect(screen.queryByRole('img')).toBeNull();
});
