import { fireEvent, render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import PixelTrail from './PixelTrail.svelte';

const children = createRawSnippet(() => ({ render: () => '<button>Press me</button>' }));

function setUp(props = {}) {
	const { container } = render(PixelTrail, { children, ...props });
	const area = container.querySelector('.pixel-trail')!;
	const move = (clientX: number, clientY = 0) => fireEvent(area, new MouseEvent('pointermove', { clientX, clientY, bubbles: true }));
	const marks = () => [...container.querySelectorAll<HTMLElement>('.trail span')];
	return { container, area, move, marks };
}

describe('PixelTrail', () => {
	it('draws nothing until the hand has moved far enough', async () => {
		const { move, marks } = setUp();
		await move(0);
		await move(5);
		expect(marks()).toHaveLength(0);
		await move(14);
		expect(marks()).toHaveLength(1);
	});

	it('fills in the marks a fast hand skipped, going through the colours in turn', async () => {
		const { move, marks } = setUp({ colors: ['red', 'blue'] });
		await move(0);
		await move(56);
		expect(marks().map((mark) => mark.style.left)).toEqual(['14px', '28px', '42px', '56px']);
		expect(marks().map((mark) => mark.style.getPropertyValue('--color'))).toEqual(['red', 'blue', 'red', 'blue']);
	});

	it('never has more marks than `length`, and keeps the newest', async () => {
		const { move, marks } = setUp({ length: 3 });
		await move(0);
		await move(14000);
		expect(marks().map((mark) => mark.style.left)).toEqual(['13972px', '13986px', '14000px']);
	});

	it('leaves one mark at most when `length` is 0', async () => {
		const { move, marks } = setUp({ length: 0 });
		await move(0);
		await move(1400);
		expect(marks()).toHaveLength(1);
	});

	it('takes a mark away when it has faded', async () => {
		const { move, marks } = setUp();
		await move(0);
		await move(28);
		await fireEvent(marks()[0], new Event('animationend'));
		expect(marks().map((mark) => mark.style.left)).toEqual(['28px']);
	});

	it('starts afresh after the hand leaves, so there is no line across the gap', async () => {
		const { area, move, marks } = setUp();
		await move(0);
		await fireEvent(area, new MouseEvent('pointerleave'));
		await move(500);
		expect(marks()).toHaveLength(0);
	});

	it('is skipped by screen readers', () => {
		expect(setUp().container.querySelector('.trail')).toHaveAttribute('aria-hidden', 'true');
	});
});
