import { render } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import ConfettiBurst from './ConfettiBurst.svelte';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

test('it throws as many pieces as you ask for, in your colours, and then tidies up', () => {
	const { container, component } = render(ConfettiBurst, { count: 6, colors: ['red', 'blue'] });
	expect(container.querySelector('.burst')).toBeNull();
	flushSync(() => component.fire());
	const pieces = [...container.querySelectorAll('span')];
	expect(pieces.map((piece) => piece.style.background)).toEqual(['red', 'blue', 'red', 'blue', 'red', 'blue']);
	flushSync(() => vi.advanceTimersByTime(3500));
	expect(container.querySelector('.burst')).toBeNull();
});

test('it can throw emoji instead', () => {
	const { container, component } = render(ConfettiBurst, { count: 3 });
	flushSync(() => component.fire(undefined, ['🧦', '🥕']));
	expect([...container.querySelectorAll('span')].map((piece) => piece.textContent)).toEqual(['🧦', '🥕', '🧦']);
});

test('firing again keeps the first burst', () => {
	const { container, component } = render(ConfettiBurst);
	flushSync(() => component.fire());
	const first = container.querySelector('.burst');
	flushSync(() => component.fire());
	expect(container.querySelectorAll('.burst')).toHaveLength(2);
	expect(container.contains(first)).toBe(true);
});
