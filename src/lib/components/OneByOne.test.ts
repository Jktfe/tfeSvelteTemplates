import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { expect, it } from 'vitest';
import OneByOne from './OneByOne.svelte';

const children = createRawSnippet(() => ({ render: () => '<p>Soup</p>' }));

// The turns need a real browser, so they're tested in tests/onebyone.spec.ts.
it('puts everything directly inside one box, with your classes on it', () => {
	const { container } = render(OneByOne, { children, class: 'my-grid' });
	expect(screen.getByText('Soup').parentElement).toBe(container.querySelector('.one-by-one.my-grid'));
});

it('hands the gap and the delay to the CSS in seconds', () => {
	const { container } = render(OneByOne, { children, gap: 0.5, delay: 2 });
	const box = container.querySelector<HTMLElement>('.one-by-one')!;
	expect(box.style.getPropertyValue('--gap')).toBe('0.5s');
	expect(box.style.getPropertyValue('--delay')).toBe('2s');
});
