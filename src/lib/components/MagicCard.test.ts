import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { beforeAll, expect, test, vi } from 'vitest';
import MagicCard from './MagicCard.svelte';

const children = createRawSnippet(() => ({ render: () => '<p>Duck</p>' }));

beforeAll(() => {
	// The test page has no screen, so nothing ever comes into view.
	vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
});

test('it shows what you put in it', () => {
	render(MagicCard, { children });
	expect(screen.getByText('Duck')).toBeInTheDocument();
});

test('you can choose the colour and size of the light', () => {
	const { container } = render(MagicCard, { children, color: 'gold', size: 100 });
	const card = container.querySelector<HTMLElement>('.magic-card')!;
	expect(card.style.getPropertyValue('--color')).toBe('gold');
	expect(card.style.getPropertyValue('--size')).toBe('100px');
});

test("it keeps your own class and attributes, and the light doesn't take away your style", () => {
	const { container } = render(MagicCard, { children, class: 'mine', id: 'duck', style: 'margin: 1px' });
	const card = container.querySelector<HTMLElement>('.magic-card')!;
	expect(card).toHaveClass('mine');
	expect(card.id).toBe('duck');
	expect(card.style.margin).toBe('1px');
	expect(card.style.getPropertyValue('--size')).toBe('320px');
});
