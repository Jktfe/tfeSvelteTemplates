import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet, tick } from 'svelte';
import { describe, expect, it } from 'vitest';
import ScratchToReveal, { distanceToLine } from './ScratchToReveal.svelte';

// Real scratching, scrolling and fading are tested in real browsers: tests/scratch-to-reveal.spec.ts

describe('distanceToLine', () => {
	const from = { x: 0, y: 0 };
	const to = { x: 10, y: 0 };

	it.each([
		['beside the middle', { x: 5, y: 3 }, 3],
		['on the line', { x: 7, y: 0 }, 0],
		['past the end', { x: 13, y: 4 }, 5],
		['before the start', { x: -3, y: 4 }, 5]
	])('measures a dot %s', (_, dot, distance) => expect(distanceToLine(dot, from, to)).toBeCloseTo(distance));

	it('copes with a tap, which has no length', () => {
		expect(distanceToLine({ x: 3, y: 4 }, from, from)).toBe(5);
	});
});

describe('ScratchToReveal', () => {
	const children = createRawSnippet(() => ({ render: () => '<a href="/prize">A biscuit</a>' }));

	function setup(props = {}) {
		const view = render(ScratchToReveal, { children, ...props });
		const content = view.container.querySelector<HTMLElement>('.content')!;
		return { ...view, content, covered: () => content.hasAttribute('inert') || content.inert === true };
	}

	it('keeps the prize out of reach until it is revealed', () => {
		expect(setup().covered()).toBe(true);
	});

	it('has a button for people who cannot scratch, and moves focus to the prize', async () => {
		const { covered, content } = setup({ buttonLabel: 'I give up' });
		await fireEvent.click(screen.getByRole('button', { name: 'I give up' }));
		await tick();
		expect(covered()).toBe(false);
		expect(document.activeElement).toBe(content);
	});

	it('can start open, and be covered again', async () => {
		const { covered, rerender } = setup({ open: true });
		expect(covered()).toBe(false);
		await rerender({ open: false });
		expect(covered()).toBe(true);
	});

	it('gives every card its own mask', () => {
		setup();
		setup();
		const ids = [...document.querySelectorAll('mask')].map((mask) => mask.id);
		expect(new Set(ids).size).toBe(2);
	});
});
