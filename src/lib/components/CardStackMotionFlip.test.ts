import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { beforeAll, expect, test } from 'vitest';
import CardStackMotionFlip from './CardStackMotionFlip.svelte';

// Dragging and flying are tested in tests/cardstackmotionflip.spec.ts.
const cards = ['One', 'Two', 'Three', 'Four'].map((title) => ({ title, content: `About ${title}` }));

beforeAll(() => {
	Element.prototype.animate ??= () => ({}) as Animation; // The pretend browser has no animations.
});

test('Next and Previous go round the deck, in both directions', async () => {
	const { container } = render(CardStackMotionFlip, { cards, label: 'Numbers' });
	const top = () => container.querySelector('li:not([aria-hidden]) strong')!.textContent;
	expect(screen.getByRole('group', { name: 'Numbers' })).toBeInTheDocument();
	expect(top()).toBe('One');
	expect(screen.getByRole('status')).toHaveTextContent('One. 1 of 4');

	for (const title of ['Four', 'Three']) {
		await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
		expect(top()).toBe(title);
	}
	for (const title of ['Four', 'One', 'Two', 'Three', 'Four', 'One']) {
		await userEvent.click(screen.getByRole('button', { name: 'Next' }));
		expect(top()).toBe(title);
	}
	expect(screen.getByRole('status')).toHaveTextContent('One. 1 of 4');
});

test('only the top card is announced', () => {
	render(CardStackMotionFlip, { cards });
	expect(screen.getAllByRole('listitem')).toHaveLength(1);
});

test('one card needs no buttons', () => {
	render(CardStackMotionFlip, { cards: cards.slice(0, 1) });
	expect(screen.getByText('One')).toBeInTheDocument();
	expect(screen.queryByRole('button')).toBeNull();
});

test('with no cards, nothing breaks', () => {
	const { container } = render(CardStackMotionFlip, { cards: [] });
	expect(container.querySelectorAll('li')).toHaveLength(0);
});

test('a card can do without a picture or any words', () => {
	const { container } = render(CardStackMotionFlip, { cards: [{ title: 'Just a title' }] });
	expect(screen.getByText('Just a title')).toBeInTheDocument();
	expect(container.querySelector('img, li p')).toBeNull();
});
