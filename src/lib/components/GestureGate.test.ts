import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import GestureGate, { isCircle, isTick, type Point } from './GestureGate.svelte';

// Real drawing, scrolling and colours are tested in real browsers: tests/gesture-gate.spec.ts

/** Part of a circle, on a pad that's 100 wide. */
function arc({ degrees = 360, radius = 35, steps = 40, squash = 1, wobble = 0 } = {}): Point[] {
	return Array.from({ length: steps + 1 }, (_, i) => {
		const angle = ((i / steps) * degrees * Math.PI) / 180;
		const r = radius * (1 + wobble * Math.sin(angle * 5));
		return { x: 50 + r * Math.cos(angle), y: 50 + r * squash * Math.sin(angle) };
	});
}

/** Straight lines from corner to corner. */
function lines(...corners: [number, number][]): Point[] {
	return corners.slice(1).flatMap(([x, y], n) => {
		const [fromX, fromY] = corners[n];
		return Array.from({ length: 11 }, (_, i) => ({ x: fromX + ((x - fromX) * i) / 10, y: fromY + ((y - fromY) * i) / 10 }));
	});
}

describe('isCircle', () => {
	it.each([
		['a neat circle', arc()],
		['one drawn the other way', arc().reverse()],
		['a quick one, with only a few points', arc({ steps: 8 })],
		['one that stops a little early', arc({ degrees: 320 })],
		['one that goes past the start', arc({ degrees: 430 })],
		['a wobbly one', arc({ wobble: 0.15 })],
		['a squashed one', arc({ squash: 0.6 })],
		['one drawn slowly at first, then quickly', [...arc({ degrees: 90, steps: 200 }), ...arc({ steps: 12 }).slice(4)]]
	])('accepts %s', (_, points) => expect(isCircle(points)).toBe(true));

	it.each([
		['a tap', [{ x: 50, y: 50 }]],
		['a tiny squiggle', arc({ radius: 5 })],
		['half a circle', arc({ degrees: 200 })],
		['a straight line', lines([10, 50], [90, 50])],
		['a scribble', lines([10, 20], [90, 30], [10, 45], [90, 60], [10, 75])],
		['a tick', lines([18, 52], [40, 78], [82, 22])]
	])('turns down %s', (_, points) => expect(isCircle(points)).toBe(false));
});

describe('isTick', () => {
	it.each([
		['a neat tick', lines([18, 52], [40, 78], [82, 22])],
		['a small one', lines([40, 50], [48, 60], [65, 38])],
		['a flat one, that ends level with its start', lines([18, 40], [40, 78], [82, 40])],
		['one with a flick at the start', lines([15, 48], [20, 52], [40, 78], [82, 22])]
	])('accepts %s', (_, points) => expect(isTick(points)).toBe(true));

	it.each([
		['a tap', [{ x: 50, y: 50 }]],
		['a swipe up', lines([50, 90], [52, 10])],
		['a swipe down with a small flick', lines([20, 20], [60, 80], [75, 65])],
		['a swipe across', lines([10, 50], [90, 48])],
		['a circle', arc()],
		['a scribble', lines([10, 40], [60, 60], [20, 70], [70, 90], [30, 50], [90, 20])]
	])('turns down %s', (_, points) => expect(isTick(points)).toBe(false));
});

describe('GestureGate', () => {
	beforeEach(() => void vi.useFakeTimers());
	afterEach(() => void vi.useRealTimers());

	const children = createRawSnippet(() => ({ render: () => '<a href="/cake">Cake</a>' }));

	function setup(props = {}) {
		const view = render(GestureGate, { children, ...props });
		const content = view.container.querySelector<HTMLElement>('.content')!;
		return {
			...view,
			content,
			locked: () => content.hasAttribute('inert') || content.inert === true,
			button: () => view.container.querySelector<HTMLButtonElement>('.veil button')!,
			status: () => view.container.querySelector('[role="status"]')!.textContent
		};
	}

	it('names the shape to draw', async () => {
		const { status, rerender } = setup();
		expect(status()).toBe('Draw a circle to open');
		await rerender({ shape: 'tick' });
		expect(status()).toBe('Draw a tick to open');
	});

	it('opens with two presses, and moves focus inside', async () => {
		const { button, status, locked, content } = setup();
		await fireEvent.click(button());
		expect(locked()).toBe(true);
		expect(status()).toBe('Press the button again to open');
		await vi.advanceTimersByTimeAsync(600);
		await fireEvent.click(button());
		await vi.advanceTimersByTimeAsync(0);
		expect(locked()).toBe(false);
		expect(document.activeElement).toBe(content);
	});

	it('ignores a double-click', async () => {
		const { button, locked } = setup();
		await fireEvent.click(button());
		await vi.advanceTimersByTimeAsync(200);
		await fireEvent.click(button());
		expect(locked()).toBe(true);
	});

	it('forgets a first press after twenty seconds', async () => {
		const { button, status, locked } = setup();
		await fireEvent.click(button());
		await vi.advanceTimersByTimeAsync(20_100);
		expect(status()).toBe('Draw a circle to open');
		await fireEvent.click(button());
		expect(locked()).toBe(true);
	});

	it('can start open, and be closed again', async () => {
		const { locked, rerender } = setup({ open: true });
		expect(locked()).toBe(false);
		await rerender({ open: false });
		expect(locked()).toBe(true);
		expect(screen.getByRole('status').textContent).toBe('Draw a circle to open');
	});
});
