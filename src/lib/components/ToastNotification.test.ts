import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ToastNotification, { toast, type ToastOptions } from './ToastNotification.svelte';

// The test page can't animate, so there's a stand-in that remembers each timer. The browser tests use real ones.
let timers: { length: number; onfinish?: () => void }[] = [];
const removers: (() => void)[] = [];
const send = (message: string, options?: ToastOptions) => removers.push(toast(message, options));

beforeEach(() => {
	timers = [];
	Element.prototype.getAnimations = () => [];
	Element.prototype.animate = vi.fn((_, length) => {
		const timer = { length, play() {}, pause() {}, cancel() {}, finished: Promise.resolve() };
		timers.push(timer);
		return timer as unknown as Animation;
	}) as typeof Element.prototype.animate;
});

afterEach(() => {
	removers.splice(0).forEach((remove) => remove());
});

describe('ToastNotification', () => {
	it('has both boxes ready before there is anything to say', () => {
		render(ToastNotification);
		expect(screen.getByRole('alert').textContent?.trim()).toBe('');
		expect(screen.getByRole('status').textContent?.trim()).toBe('');
	});

	it('interrupts for an error, and not for anything else', async () => {
		render(ToastNotification);
		send('Saved', { kind: 'success' });
		send('It broke', { kind: 'error' });
		await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('It broke'));
		expect(screen.getByRole('status')).toHaveTextContent('Saved');
		expect(screen.getByRole('alert')).not.toHaveTextContent('Saved');
	});

	it('leaves after 5 seconds, unless it is an error or has a button', async () => {
		render(ToastNotification);
		send('It broke', { kind: 'error' });
		send('Deleted', { action: { label: 'Undo', onclick() {} } });
		send('Saved');
		await screen.findByText('Saved');
		expect(timers.map((timer) => timer.length)).toEqual([5000]);
		timers[0].onfinish?.();
		await waitFor(() => expect(screen.queryByText('Saved')).toBeNull());
		expect(screen.getByText('It broke')).toBeInTheDocument();
	});

	it('gives people longer to read a long message', async () => {
		render(ToastNotification);
		send('a'.repeat(120));
		await waitFor(() => expect(timers.map((timer) => timer.length)).toEqual([10_000]));
	});

	it('runs the action, then closes', async () => {
		const undo = vi.fn();
		render(ToastNotification);
		send('Deleted', { action: { label: 'Undo', onclick: undo } });
		await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
		expect(undo).toHaveBeenCalledOnce();
		await waitFor(() => expect(screen.queryByText('Deleted')).toBeNull());
	});

	it('gives back a function that takes the message away', async () => {
		render(ToastNotification);
		const done = toast('Sending…', { seconds: 0 });
		await screen.findByText('Sending…');
		done();
		await waitFor(() => expect(screen.queryByText('Sending…')).toBeNull());
	});

	it('shows words as words, never as HTML', async () => {
		render(ToastNotification);
		send('<b>Bold</b>');
		expect(await screen.findByText('<b>Bold</b>')).toBeInTheDocument();
	});
});
