import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import DragGallery from './DragGallery.svelte';

const photos = [
	{ src: '/a.jpg', alt: 'A cottage', text: 'We had the shed' },
	{ src: '/b.jpg', alt: 'A door' },
	{ src: '/c.jpg', alt: 'A key' }
];
const button = (name: string) => screen.getByRole('button', { name });

describe('DragGallery', () => {
	it('puts every photo on the film, and describes each one once', () => {
		render(DragGallery, { photos, label: 'Negatives' });
		expect(screen.getByRole('list', { name: 'Negatives' })).toBeInTheDocument();
		expect(screen.getAllByRole('img').map((img) => img.getAttribute('alt'))).toEqual(['A cottage', 'A door', 'A key']);
	});

	it('shows the first one large, with its words', () => {
		const { container } = render(DragGallery, { photos });
		expect(container.querySelector('figure img')).toHaveAttribute('src', '/a.jpg');
		expect(screen.getByText('We had the shed')).toBeInTheDocument();
		expect(screen.getByRole('status')).toHaveTextContent('A cottage. 1 of 3');
	});

	it('tells the page where the film is going', async () => {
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
		render(DragGallery, props);
		await userEvent.click(button('Next'));
		expect(index).toBe(1);
	});

	it('stops at both ends, and the button keeps its focus', async () => {
		render(DragGallery, { photos, index: 1 });
		await userEvent.click(button('Next'));
		await userEvent.click(button('Next'));
		expect(button('Next')).toHaveAttribute('aria-disabled', 'true');
		expect(button('Next')).toHaveFocus();
	});

	it('copes with one photo, or none', () => {
		const { unmount } = render(DragGallery, { photos: photos.slice(0, 1) });
		expect(screen.queryByRole('button')).not.toBeInTheDocument();
		unmount();
		render(DragGallery, { photos: [] });
		expect(screen.queryByRole('img')).not.toBeInTheDocument();
	});
});
