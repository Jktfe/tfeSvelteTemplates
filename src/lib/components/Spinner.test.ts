/**
 * Spinner: what a screen reader is told, and when.
 * The juggling, the wait before showing and the sizes need a real browser,
 * so they are tested in tests/spinner.spec.ts.
 */

import { render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Spinner from './Spinner.svelte';

const wait = async (ms: number) => {
	await vi.advanceTimersByTimeAsync(ms);
	await tick();
};

describe('Spinner', () => {
	beforeEach(() => void vi.useFakeTimers());
	afterEach(() => void vi.useRealTimers());

	it('is an empty status at first, so that the words arrive as news', async () => {
		render(Spinner);
		expect(screen.getByRole('status').textContent!.trim()).toBe('');
		await wait(350);
		expect(screen.getByRole('status').textContent!.trim()).toBe('Loading');
	});

	it('says your words', async () => {
		render(Spinner, { label: 'Fetching your socks' });
		await wait(350);
		expect(screen.getByRole('status').textContent!.trim()).toBe('Fetching your socks');
	});

	it('says nothing at all if it has gone before it showed', async () => {
		const view = render(Spinner);
		const status = screen.getByRole('status');
		await wait(200);
		view.unmount();
		await wait(500);
		expect(status.textContent!.trim()).toBe('');
	});

	it('keeps out of the way when the words are already on the page', async () => {
		const { container } = render(Spinner, { label: '' });
		await wait(350);
		expect(screen.queryByRole('status')).toBeNull();
		expect(container.querySelector('.spinner')!.getAttribute('aria-hidden')).toBe('true');
		expect(container.textContent!.trim()).toBe('');
	});

	it('juggles three balls, which screen readers skip', () => {
		const { container } = render(Spinner);
		expect(container.querySelectorAll('.ball')).toHaveLength(3);
		expect(container.querySelector('.balls')!.getAttribute('aria-hidden')).toBe('true');
	});
});
