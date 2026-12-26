import { render, screen } from '@testing-library/svelte';
import { expect, it } from 'vitest';
import Kintsugi from './Kintsugi.svelte';

// The breaking and mending need real scrolling, so they're tested in tests/kintsugi.spec.ts.
const bowl = { src: '/bowl.jpg', alt: 'A blue bowl', title: 'The bowl', text: 'It slipped.' };

it('describes each picture once, though it’s in nine pieces', () => {
	const { container } = render(Kintsugi, { pictures: [bowl, { src: '/jug.jpg', alt: 'A jug' }] });
	expect(screen.getAllByRole('img').map((img) => img.getAttribute('alt'))).toEqual(['A blue bowl', 'A jug']);
	expect(container.querySelectorAll('img')).toHaveLength(18);
	expect(screen.getByText('The bowl')).toBeInTheDocument();
	expect(screen.getByText('It slipped.')).toBeInTheDocument();
	expect(container.querySelectorAll('figcaption')).toHaveLength(1); // No empty box under the second one.
});

it('breaks four pictures in a row in four different ways', () => {
	const { container } = render(Kintsugi, { pictures: [bowl, bowl, bowl, bowl] });
	const breaks = [...container.querySelectorAll('svg')].map((svg) => svg.innerHTML);
	expect(new Set(breaks).size).toBe(4);
});

it('copes with nothing to show', () => {
	const { container } = render(Kintsugi, { pictures: [] });
	expect(container.querySelector('figure')).toBeNull();
});
