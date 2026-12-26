import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import Timeline from './Timeline.svelte';

const goat = [
	{ when: 'Monday', title: 'No goat', icon: '0' },
	{ when: 'Tuesday', title: 'A goat', text: 'Oh.', href: '/goat' },
	{ when: 'Friday', title: 'Two goats', done: false }
];

describe('Timeline', () => {
	it('is a numbered list, in the order given', () => {
		render(Timeline, { items: goat });
		expect(screen.getByRole('list').tagName).toBe('OL');
		const items = screen.getAllByRole('listitem');
		expect(items.map((item) => item.querySelector('.title')!.textContent)).toEqual(['No goat', 'A goat', 'Two goats']);
	});

	it('only makes a link, or a bit more text, when there is one', () => {
		const { container } = render(Timeline, { items: goat });
		expect(screen.getAllByRole('link')).toHaveLength(1);
		expect(screen.getByRole('link', { name: 'A goat' }).getAttribute('href')).toBe('/goat');
		expect(container.querySelectorAll('p')).toHaveLength(1);
	});

	it('says what is still to come, and leaves icons out of what is read', () => {
		const { container } = render(Timeline, { items: goat });
		const [monday, , friday] = screen.getAllByRole('listitem');
		expect(friday.textContent).toContain('Friday, still to come');
		expect(monday.textContent).not.toContain('still to come');
		for (const marker of container.querySelectorAll('.marker')) expect(marker.getAttribute('aria-hidden')).toBe('true');
	});

	it('dots the line that leads to something still to come', () => {
		render(Timeline, { items: goat });
		expect(screen.getAllByRole('listitem').map((item) => item.classList.contains('dotted'))).toEqual([false, true, false]);
	});

	it('hides nothing before it knows what is on the screen', () => {
		const { container } = render(Timeline, { items: goat });
		expect(container.querySelector('.waiting')).toBeNull();
	});

	it('copes with nothing, and with items that change', async () => {
		const { rerender } = render(Timeline, { items: [] });
		expect(screen.queryAllByRole('listitem')).toHaveLength(0);
		await rerender({ items: goat });
		expect(screen.getAllByRole('listitem')).toHaveLength(3);
	});
});
