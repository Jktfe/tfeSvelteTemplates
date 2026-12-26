import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { beforeAll, describe, expect, it } from 'vitest';
import ShuffleGrid, { type ShuffleGridItem } from './ShuffleGrid.svelte';

const items: ShuffleGridItem[] = [
	{ id: 'glove', title: 'Glove', tags: ['Clothes'] },
	{ id: 'parrot', title: 'Parrot', text: 'Loud', tags: ['Alive', 'Musical'] },
	{ id: 'drum', title: 'Drum', href: '/drum', tags: ['Musical'] },
	{ id: 'key', title: 'Key' }
];
const show = (props = {}) => render(ShuffleGrid, { items, label: 'Lost property', ...props });
const titles = () => screen.getAllByRole('listitem').map((card) => card.querySelector('strong')!.textContent);
const buttons = () => screen.getAllByRole('button').map((button) => button.textContent!.trim().replace(/\s+/g, ' '));

// The test page can't animate, so finish at once.
beforeAll(() => {
	Element.prototype.getAnimations = () => [];
	Element.prototype.animate = () => ({ cancel() {}, finished: Promise.resolve() }) as unknown as Animation;
});

describe('ShuffleGrid', () => {
	it('makes a button for each different tag, and says how many it finds', () => {
		show();
		expect(buttons()).toEqual(['All 4', 'Clothes 1', 'Alive 1', 'Musical 2']);
		expect(titles()).toEqual(['Glove', 'Parrot', 'Drum', 'Key']);
	});

	it('shows the cards with a tag, and then everything again', async () => {
		show();
		await fireEvent.click(screen.getByRole('button', { name: /^Musical/ }));
		expect(titles()).toEqual(['Parrot', 'Drum']);
		expect(screen.getByRole('status')).toHaveTextContent('2 of 4');
		expect(screen.getByRole('button', { name: /^Musical/ })).toHaveAttribute('aria-pressed', 'true');
		expect(screen.getByRole('button', { name: /^All/ })).toHaveAttribute('aria-pressed', 'false');
		await fireEvent.click(screen.getByRole('button', { name: /^All/ }));
		expect(titles()).toHaveLength(4);
	});

	it('only makes a link of a card that goes somewhere', () => {
		show();
		expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/drum']);
	});

	it('starts with the filter you choose, and with everything if nothing has that tag', async () => {
		const { rerender } = show({ filter: 'Alive' });
		expect(titles()).toEqual(['Parrot']);
		await rerender({ filter: 'Edible' });
		expect(titles()).toHaveLength(4);
		expect(screen.getByRole('button', { name: /^All/ })).toHaveAttribute('aria-pressed', 'true');
	});

	it('shows everything if the last card with the chosen tag goes', async () => {
		const { rerender } = show({ filter: 'Clothes' });
		expect(titles()).toEqual(['Glove']);
		await rerender({ items: items.slice(1) });
		expect(titles()).toEqual(['Parrot', 'Drum', 'Key']);
	});

	it('leaves the buttons out if there are no tags', () => {
		show({ items: [{ id: 'key', title: 'Key' }] });
		expect(screen.queryByRole('button')).toBeNull();
		expect(titles()).toEqual(['Key']);
	});

	it('ignores an empty tag', () => {
		show({ items: [...items, { id: 'hat', title: 'Hat', tags: ['', 'Clothes'] }] });
		expect(buttons()).toEqual(['All 5', 'Clothes 2', 'Alive 1', 'Musical 2']);
	});

	it('draws your own cards, and uses your word for All', () => {
		show({ all: 'Everything', card: createRawSnippet((item: () => ShuffleGridItem) => ({ render: () => `<em>${item().title}!</em>` })) });
		expect(buttons()[0]).toBe('Everything 4');
		expect(screen.getByText('Parrot!')).toBeInTheDocument();
	});
});
