import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet, flushSync } from 'svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import ClickSpark from './ClickSpark.svelte';

const children = createRawSnippet(() => ({ render: () => '<button>Hit me</button>' }));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

test('a click makes sparks where the pointer was, and then they go', async () => {
	const { container } = render(ClickSpark, { children, count: 7, shape: 'star', color: 'red' });
	await fireEvent.click(screen.getByRole('button'), { clientX: 30, clientY: 40, detail: 1 });
	const burst = container.querySelector<HTMLElement>('.burst')!;
	expect(burst.style).toMatchObject({ left: '30px', top: '40px', color: 'red' });
	expect(burst.querySelectorAll('.star')).toHaveLength(7);
	flushSync(() => vi.advanceTimersByTime(600));
	expect(container.querySelector('.burst')).toBeNull();
});

test('every click gets its own sparks', async () => {
	const { container } = render(ClickSpark, { children });
	for (let i = 0; i < 3; i++) await fireEvent.click(screen.getByRole('button'), { detail: 1 });
	expect(container.querySelectorAll('.burst')).toHaveLength(3);
});
