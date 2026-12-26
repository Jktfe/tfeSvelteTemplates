import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import CardStack from './CardStack.svelte';

const cards = [
	{ image: '/one.jpg', title: 'Mountain', content: 'Cold air and clear views.' },
	{ image: '/two.jpg', title: 'Ocean', content: '<em>Waves at dusk</em>' },
	{ title: 'Forest', content: 'Sun through the canopy.' }
];

const print = (title: string) => screen.getByRole('button', { name: new RegExp(title) });

describe('CardStack', () => {
	it('renders a labelled group of native buttons', () => {
		render(CardStack, { cards });
		expect(screen.getByRole('region', { name: 'Card stack' })).toBeInTheDocument();
		expect(screen.getAllByRole('button', { name: /^Card / })).toHaveLength(3);
		expect(print('Mountain')).toHaveAccessibleName('Card 1 of 3: Mountain');
		expect(print('Mountain')).toHaveAttribute('type', 'button');
	});

	it('reveals only the picked caption and displays markup literally', async () => {
		render(CardStack, { cards });
		const ocean = print('Ocean');
		expect(screen.queryByText(cards[1].content)).not.toBeInTheDocument();
		await fireEvent.click(ocean);
		expect(ocean).toHaveAttribute('aria-pressed', 'true');
		expect(ocean).toHaveAccessibleDescription(/<em>Waves at dusk<\/em>/);
		expect(screen.getByText(cards[1].content).querySelector('em')).toBeNull();
		await fireEvent.click(ocean);
		expect(ocean).toHaveAttribute('aria-pressed', 'false');
		expect(screen.queryByText(cards[1].content)).not.toBeInTheDocument();
	});

	it('wraps on arrow keys, moving focus with the picked print', async () => {
		render(CardStack, { cards });
		print('Mountain').focus();
		await fireEvent.keyDown(print('Mountain'), { key: 'ArrowLeft' });
		expect(print('Forest')).toHaveFocus();
		expect(print('Forest')).toHaveAttribute('aria-pressed', 'true');
		await fireEvent.keyDown(print('Forest'), { key: 'Escape' });
		expect(print('Forest')).toHaveAttribute('aria-pressed', 'false');
	});

	it('mirrors the arrow direction in the right-to-left fan', async () => {
		render(CardStack, { cards, stackDirection: 'rtl' });
		await fireEvent.keyDown(print('Mountain'), { key: 'ArrowLeft' });
		expect(print('Ocean')).toHaveFocus();
		expect(print('Ocean')).toHaveAttribute('aria-pressed', 'true');
	});

	it('has visible browse controls and a position readout', async () => {
		render(CardStack, { cards });
		expect(screen.getByText('1 of 3')).toBeInTheDocument();
		await fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
		expect(print('Forest')).toHaveAttribute('aria-pressed', 'true');
		expect(screen.getByText('3 of 3')).toBeInTheDocument();
		await fireEvent.click(screen.getByRole('button', { name: 'Next' }));
		expect(print('Mountain')).toHaveAttribute('aria-pressed', 'true');
	});

	it('labels a print without a title as Untitled', () => {
		render(CardStack, { cards: [{ image: '/one.jpg', content: 'No title here.' }] });
		expect(screen.getByRole('button', { name: 'Card 1 of 1: Untitled' })).toBeInTheDocument();
		expect(screen.getByText('Untitled')).toBeInTheDocument();
	});

	it('lets a single print open and close', async () => {
		render(CardStack, { cards: cards.slice(0, 1) });
		const only = print('Mountain');
		await fireEvent.click(only);
		expect(only).toHaveAttribute('aria-pressed', 'true');
		expect(screen.getByText(cards[0].content)).toBeInTheDocument();
		await fireEvent.click(only);
		expect(only).toHaveAttribute('aria-pressed', 'false');
	});

	it('applies cardWidth and cardHeight to the fan', () => {
		const { container } = render(CardStack, { cards, cardWidth: 220, cardHeight: 160 });
		const wrapper = container.querySelector('.cards-wrapper');
		expect(wrapper).toHaveStyle({ '--width': '220px', '--shape': '220 / 160' });
	});

	it('sets the reading direction of the fan from stackDirection', () => {
		const { container } = render(CardStack, { cards, stackDirection: 'rtl' });
		expect(container.querySelector('.cards-wrapper')).toHaveAttribute('dir', 'rtl');
		const { container: ltr } = render(CardStack, { cards });
		expect(ltr.querySelector('.cards-wrapper')).toHaveAttribute('dir', 'ltr');
	});

	it('renders nothing for an empty list', () => {
		render(CardStack);
		expect(screen.queryByRole('region')).not.toBeInTheDocument();
	});

	it('throws the front print when you move on to the next one, even the first time', async () => {
		render(CardStack, { cards });
		const next = screen.getByRole('button', { name: 'Next' });
		await fireEvent.click(next);
		expect(print('Mountain')).toHaveClass('thrown');
		await fireEvent.animationEnd(print('Mountain'));
		expect(print('Mountain')).not.toHaveClass('thrown');
		await fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
		expect(document.querySelector('.thrown')).toBeNull();
	});

	it('never throws a print that is staying at the front', async () => {
		render(CardStack, { cards: cards.slice(0, 1) });
		await fireEvent.click(print('Mountain'));
		await fireEvent.keyDown(print('Mountain'), { key: 'ArrowRight' });
		expect(document.querySelector('.thrown')).toBeNull();
	});

	it('lets every print finish its flight, however quickly you press', async () => {
		render(CardStack, { cards });
		const next = screen.getByRole('button', { name: 'Next' });
		for (let i = 0; i < 3; i++) await fireEvent.click(next);
		expect(print('Ocean')).toHaveClass('thrown');
		expect(print('Forest')).toHaveClass('thrown');
		await fireEvent.animationEnd(print('Ocean'));
		expect(print('Ocean')).not.toHaveClass('thrown');
		expect(print('Forest')).toHaveClass('thrown');
		// Going back to a print that is still in the air catches it.
		await fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
		expect(print('Forest')).not.toHaveClass('thrown');
	});
});
