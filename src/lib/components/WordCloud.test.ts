import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import WordCloud from './WordCloud.svelte';

const words = [
	{ text: 'jam', weight: 1 },
	{ text: 'coffee', weight: 101 },
	{ text: 'tea', weight: 26 }
];
const sizes = () =>
	Object.fromEntries(screen.getAllByRole('listitem').map((li) => [li.textContent?.trim(), Number(li.style.getPropertyValue('--size'))]));

describe('WordCloud', () => {
	it('sizes words between the smallest and largest, by weight', () => {
		render(WordCloud, { words, minSize: 10, maxSize: 30 });
		expect(sizes()).toEqual({ jam: 10, tea: 20, coffee: 30 });
	});

	it('puts the heaviest word in the middle', () => {
		render(WordCloud, { words: [...words, { text: 'eggs', weight: 20 }, { text: 'toast', weight: 50 }] });
		expect(screen.getAllByRole('listitem')[2].textContent?.trim()).toBe('coffee');
	});

	it('copes with no words, one word, and equal weights', () => {
		const { container, unmount } = render(WordCloud, { words: [] });
		expect(container.querySelectorAll('li')).toHaveLength(0);
		unmount();
		render(WordCloud, { words: [{ text: 'a', weight: 5 }, { text: 'b', weight: 5 }], minSize: 20 });
		expect(sizes()).toEqual({ a: 20, b: 20 });
	});

	it('shows the same word twice if it is given twice', () => {
		render(WordCloud, { words: [words[0], words[0]] });
		expect(screen.getAllByText('jam')).toHaveLength(2);
	});

	it('makes links, and buttons that say which word was pressed', async () => {
		const onWordClick = vi.fn();
		render(WordCloud, { words: [{ text: 'home', weight: 1, href: '/home' }, words[1]], onWordClick });
		expect(screen.getByRole('link', { name: 'home' }).getAttribute('href')).toBe('/home');
		await userEvent.click(screen.getByRole('button', { name: 'coffee' }));
		expect(onWordClick).toHaveBeenCalledExactlyOnceWith(expect.objectContaining(words[1]));
	});

	it('is a named list', () => {
		render(WordCloud, { words, label: 'Breakfast' });
		expect(screen.getByRole('list', { name: 'Breakfast' })).toBeTruthy();
	});
});
