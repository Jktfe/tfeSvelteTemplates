import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import MomentumSlider from './MomentumSlider.svelte';

const photos = [
	{ src: '/a.jpg', alt: 'A goose', title: 'The Chair', text: 'Never lost a vote' },
	{ src: '/b.jpg', alt: 'A sheep' },
	{ src: '/c.jpg', alt: 'A cat' }
];
const button = (name: string) => screen.getByRole('button', { name });

describe('MomentumSlider', () => {
	it('shows every picture, with its words', () => {
		render(MomentumSlider, { photos, label: 'The board' });
		expect(screen.getByRole('list', { name: 'The board' })).toBeInTheDocument();
		expect(screen.getAllByRole('img').map((img) => img.getAttribute('alt'))).toEqual(['A goose', 'A sheep', 'A cat']);
		expect(screen.getByText('Never lost a vote')).toBeInTheDocument();
	});

	it('says which picture is in the middle', async () => {
		render(MomentumSlider, { photos });
		expect(screen.getByRole('status')).toHaveTextContent('The Chair. 1 of 3');
		await userEvent.click(button('Next'));
		expect(screen.getByRole('status')).toHaveTextContent('A sheep. 2 of 3');
		expect(screen.getAllByRole('listitem').map((li) => li.getAttribute('aria-current'))).toEqual(['false', 'true', 'false']);
	});

	it('stops at both ends, and the button keeps its focus', async () => {
		render(MomentumSlider, { photos, index: 1 });
		await userEvent.click(button('Next'));
		await userEvent.click(button('Next'));
		expect(screen.getByRole('status')).toHaveTextContent('3 of 3');
		expect(button('Next')).toHaveAttribute('aria-disabled', 'true');
		expect(button('Next')).toHaveFocus();
	});

	it('tells the page which picture is in the middle', async () => {
		let index = 0;
		const props = {
			photos,
			get index() {
				return index;
			},
			set index(value) {
				index = value;
			}
		};
		render(MomentumSlider, props);
		await userEvent.click(button('Next'));
		expect(index).toBe(1);
	});

	it('copes with one picture, or none', () => {
		const { unmount } = render(MomentumSlider, { photos: photos.slice(0, 1) });
		expect(screen.queryByRole('button')).not.toBeInTheDocument();
		unmount();
		render(MomentumSlider, { photos: [] });
		expect(screen.queryByRole('img')).not.toBeInTheDocument();
	});
});
