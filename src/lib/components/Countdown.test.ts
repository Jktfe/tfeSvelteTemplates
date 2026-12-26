import { render, screen } from '@testing-library/svelte';
import { createRawSnippet, flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Countdown from './Countdown.svelte';

const children = createRawSnippet(() => ({ render: () => '<p>Toast!</p>' }));
const numbers = () => [...document.querySelectorAll('.spoken')].map((el) => Number(el.textContent));
const inSeconds = (seconds: number) => Date.now() + seconds * 1000;
function wait(seconds: number) {
	vi.advanceTimersByTime(seconds * 1000);
	flushSync();
}

describe('Countdown', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2030-01-01T00:00:00Z'));
	});
	afterEach(() => vi.useRealTimers());

	it('shares the time between the units', () => {
		render(Countdown, { to: inSeconds(2 * 86400 + 3 * 3600 + 4 * 60 + 5) });
		expect(numbers()).toEqual([2, 3, 4, 5]);
		wait(6);
		expect(numbers()).toEqual([2, 3, 3, 59]);
	});

	it('gives the biggest unit everything above it', () => {
		render(Countdown, { to: inSeconds(2 * 86400 + 60), units: ['hours', 'minutes'] });
		expect(numbers()).toEqual([48, 1]);
	});

	it('flips from the number before', () => {
		render(Countdown, { to: inSeconds(59), units: ['minutes', 'seconds'] });
		const old = [...document.querySelectorAll('.old.top')].map((el) => el.textContent);
		expect(old).toEqual(['01', '00']);
	});

	it('says "minute" when there is one', () => {
		render(Countdown, { to: inSeconds(62), units: ['minutes', 'seconds'] });
		expect(screen.getByRole('timer').textContent).toMatch(/minute(?!s).*seconds/s);
	});

	it.each([Date.parse('2030-01-01T00:00:09Z'), '2030-01-01T00:00:09Z', new Date('2030-01-01T00:00:09Z')])('understands %s', (to) => {
		render(Countdown, { to, units: ['seconds'] });
		expect(numbers()).toEqual([9]);
	});

	it('shows what is inside when the time comes, and calls ondone once', () => {
		const ondone = vi.fn();
		render(Countdown, { to: inSeconds(3), children, ondone });
		wait(2.9);
		expect(ondone).not.toHaveBeenCalled();
		expect(screen.queryByText('Toast!')).toBeNull();
		wait(5);
		expect(ondone).toHaveBeenCalledOnce();
		expect(screen.getByRole('status').textContent).toBe('Toast!');
		expect(screen.queryByRole('timer')).toBeNull();
	});

	it('stays at zero with nothing inside, and starts again with a new time', async () => {
		const { rerender } = render(Countdown, { to: inSeconds(1), units: ['seconds'] });
		wait(2);
		expect(numbers()).toEqual([0]);
		await rerender({ to: inSeconds(5), units: ['seconds'] });
		expect(numbers()).toEqual([5]);
		wait(1);
		expect(numbers()).toEqual([4]);
	});

	it('is done straight away if the moment has passed', () => {
		render(Countdown, { to: '2020-01-01', children });
		expect(screen.getByText('Toast!')).toBeTruthy();
	});

	it('makes a mistake in the date easy to see', () => {
		const ondone = vi.fn();
		render(Countdown, { to: 'next Tuesday, probably', children, ondone });
		wait(1);
		expect(numbers()).toEqual([NaN, NaN, NaN, NaN]);
		expect(screen.queryByText('Toast!')).toBeNull();
		expect(ondone).not.toHaveBeenCalled();
	});
});
