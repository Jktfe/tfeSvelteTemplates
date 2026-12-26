import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import FanDeckCarousel from './FanDeckCarousel.svelte';

const cards = [
	{ title: 'The Kettle', text: 'It will boil', corner: 'K' },
	{ title: 'The Key' },
	{ title: 'The Moon' }
];
const button = (name: string) => screen.getByRole('button', { name });
const up = () => screen.getAllByRole('listitem').findIndex((li) => li.getAttribute('aria-current') === 'true');

describe('FanDeckCarousel', () => {
	it('shows every card, with its words and what’s in its corners', () => {
		render(FanDeckCarousel, { cards, label: 'Fortunes' });
		expect(screen.getByRole('list', { name: 'Fortunes' })).toBeInTheDocument();
		expect(screen.getAllByRole('listitem')).toHaveLength(3);
		expect(screen.getByText('It will boil')).toBeInTheDocument();
		expect(screen.getAllByText('K')).toHaveLength(2);
		expect(screen.getAllByText('2')).toHaveLength(2); // Its number, as it has no corner of its own.
	});

	it('starts wherever it’s told to', () => {
		render(FanDeckCarousel, { cards, index: 1 });
		expect(up()).toBe(1);
		expect(screen.getByRole('status')).toHaveTextContent('The Key. 2 of 3');
	});

	it('stops at both ends, and the button keeps its focus', async () => {
		render(FanDeckCarousel, { cards });
		for (let i = 0; i < 4; i++) await userEvent.click(button('Next'));
		expect(up()).toBe(2);
		expect(button('Next')).toHaveAttribute('aria-disabled', 'true');
		expect(button('Next')).toHaveFocus();
		for (let i = 0; i < 4; i++) await userEvent.click(button('Previous'));
		expect(up()).toBe(0);
	});

	it('tells the page which card is up', async () => {
		let index = 0;
		const props = {
			cards,
			get index() {
				return index;
			},
			set index(value) {
				index = value;
			}
		};
		render(FanDeckCarousel, props);
		await userEvent.click(button('Next'));
		expect(index).toBe(1);
	});

	it('copes with an index that’s too big, one card, or none', () => {
		const first = render(FanDeckCarousel, { cards, index: 99 });
		expect(up()).toBe(2);
		first.unmount();
		const second = render(FanDeckCarousel, { cards: cards.slice(0, 1) });
		expect(screen.queryByRole('button')).not.toBeInTheDocument();
		second.unmount();
		render(FanDeckCarousel, { cards: [] });
		expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
	});
});
