import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { expect, it } from 'vitest';
import ExplainerCanvas from './ExplainerCanvas.svelte';

const cards = [
	{ id: 'goose', title: 'The goose', x: 0, y: 0, links: ['door', 'nowhere'] },
	{ id: 'door', title: 'The door', x: 300, y: 50, links: ['goose'] },
	{ id: 'you', title: 'You', x: 600, y: 400 }
];
const children = createRawSnippet(() => ({ render: () => '<p>Honk</p>' }));

// Opening, dragging and the keyboard need a real browser, so they're tested in tests/explainercanvas.spec.ts.
it('leaves out a link to a card that isn’t there', () => {
	render(ExplainerCanvas, { cards, children });
	expect(screen.getAllByText(/./, { selector: 'a' }).map((link) => link.textContent)).toEqual(['The door', 'The goose']);
});

it('draws one thread between two cards that lead to each other', () => {
	const { container } = render(ExplainerCanvas, { cards, children });
	expect(container.querySelectorAll('path')).toHaveLength(1);
});

it('keeps two boards apart', () => {
	const first = render(ExplainerCanvas, { cards, children });
	const second = render(ExplainerCanvas, { cards, children });
	const names = [first, second].map(({ container }) => container.querySelector('details')!.getAttribute('name'));
	expect(names[0]).toBeTruthy();
	expect(names[0]).not.toBe(names[1]);
	const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);
	expect(new Set(ids).size).toBe(ids.length);
});

it('manages with no cards', () => {
	render(ExplainerCanvas, { cards: [], children, label: 'Empty' });
	expect(screen.getByRole('region', { name: 'Empty' })).toBeInTheDocument();
});
