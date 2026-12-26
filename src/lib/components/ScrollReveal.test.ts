// The movement is CSS, so these tests cover what the component passes to it.
// Scrolling is checked in a real browser: see tests/scrollreveal.spec.ts.
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import ScrollReveal from './ScrollReveal.svelte';

const children = createRawSnippet(() => ({ render: () => '<p>Hello</p>' }));

function setup(props = {}) {
	render(ScrollReveal, { children, ...props });
	const child = screen.getByText('Hello');
	return { child, wrapper: child.parentElement! };
}

describe('ScrollReveal', () => {
	it('leaves its children alone, so they are readable without JavaScript', () => {
		const { child } = setup();
		expect(child).toBeVisible();
		expect(child).not.toHaveAttribute('style');
	});

	it('moves up by 48px, with a small stagger, unless told otherwise', () => {
		const { wrapper } = setup();
		expect(wrapper).toHaveClass('scroll-reveal', 'up');
		expect(wrapper.style.getPropertyValue('--distance')).toBe('48px');
		expect(wrapper.style.getPropertyValue('--stagger')).toBe('15%');
	});

	it.each(['up', 'down', 'left', 'right', 'scale', 'rotate'] as const)('accepts %s', (direction) => {
		expect(setup({ direction }).wrapper).toHaveClass(direction);
	});

	it('passes your distance, stagger and classes on', () => {
		const { wrapper } = setup({ distance: 90, stagger: 0, class: 'grid' });
		expect(wrapper).toHaveClass('grid');
		expect(wrapper.style.getPropertyValue('--distance')).toBe('90px');
		expect(wrapper.style.getPropertyValue('--stagger')).toBe('0%');
	});

	// The old version took milliseconds, so 80 is a likely leftover.
	it.each([[80, '30%'], [-5, '0%']])('keeps a stagger of %s in range', (stagger, expected) => {
		expect(setup({ stagger }).wrapper.style.getPropertyValue('--stagger')).toBe(expected);
	});
});
