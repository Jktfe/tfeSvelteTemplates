import { render, screen } from '@testing-library/svelte';
import { expect, it } from 'vitest';
import CinemaReel from './CinemaReel.svelte';

// The light needs real scrolling, so it's tested in tests/cinemareel.spec.ts.
it('shows every picture in order, with its words and description', () => {
	render(CinemaReel, {
		stills: [
			{ src: '/sea.jpg', alt: 'A wave', title: 'The sea', text: 'Taking the picnic.' },
			{ src: '/sky.jpg', alt: 'Green lights' }
		]
	});
	expect(screen.getAllByRole('img').map((img) => img.getAttribute('alt'))).toEqual(['A wave', 'Green lights']);
	expect(screen.getByText('The sea')).toBeInTheDocument();
	expect(screen.getByText('Taking the picnic.')).toBeInTheDocument();
	expect(document.querySelectorAll('figcaption')).toHaveLength(1); // No empty box under the second one.
});

it('copes with nothing to show', () => {
	const { container } = render(CinemaReel, { stills: [] });
	expect(container.querySelector('figure')).toBeNull();
});
