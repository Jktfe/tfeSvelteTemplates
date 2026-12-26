import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { expect, test } from 'vitest';
import Wobble from './Wobble.svelte';

// The wobble needs real scrolling, so it's tested in tests/wobble.spec.ts.
const children = createRawSnippet(() => ({ render: () => '<p>Cheese</p>' }));

test('it shows what you put in it, standing up straight', () => {
	render(Wobble, { children });
	expect(screen.getByText('Cheese').parentElement!.style.transform).toBe('');
});

test('it keeps your own class and attributes', () => {
	const { container } = render(Wobble, { children, class: 'mine', id: 'lunch' });
	expect(container.querySelector('#lunch')).toHaveClass('mine');
});
