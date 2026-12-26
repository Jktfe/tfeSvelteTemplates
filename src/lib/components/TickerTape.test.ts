import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import TickerTape from './TickerTape.svelte';

const items = [
	{ label: 'Biscuits', value: '3 left', change: -70 },
	{ label: 'Odd socks', value: 14, change: 56 },
	{ label: 'Tea', change: 0 },
	{ label: 'News', href: '/news' }
];
const said = (el: Element) => el.textContent!.replace(/\s+/g, ' ').trim();

describe('TickerTape', () => {
	it('says which way each thing has gone', () => {
		const { container } = render(TickerTape, { items, label: 'Kitchen' });
		expect(screen.getByRole('group', { name: 'Kitchen' })).toBeTruthy();
		const [biscuits, socks, tea, news] = [...container.querySelector('ul')!.children].map(said);
		expect(biscuits).toBe('Biscuits 3 left down ▼ 70%');
		expect(socks).toBe('Odd socks 14 up ▲ 56%');
		expect(tea).toBe('Tea no change ● 0%');
		expect(news).toBe('News');
	});

	it('hides the second copy from keyboards and screen readers', () => {
		const { container } = render(TickerTape, { items });
		const [first, second] = container.querySelectorAll('ul');
		expect(first.getAttribute('aria-hidden')).toBeNull();
		expect(second.getAttribute('aria-hidden')).toBe('true');
		expect(second.inert).toBe(true);
		expect(said(second)).toBe(said(first));
	});

	it('only draws a value afresh when it changes', async () => {
		const { container, rerender } = render(TickerTape, { items });
		const [biscuits, socks] = container.querySelectorAll('b');
		await rerender({ items: [{ ...items[0], value: '2 left' }, ...items.slice(1)] });
		const [newBiscuits, sameSocks] = container.querySelectorAll('b');
		expect(newBiscuits).not.toBe(biscuits);
		expect(newBiscuits.textContent).toBe('2 left');
		expect(sameSocks).toBe(socks);
	});
});
