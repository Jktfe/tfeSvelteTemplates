import { render, screen, fireEvent } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import NotificationCentre from './NotificationCentre.svelte';

const NOW = '2026-06-06T12:00:00Z';

const items = [
	{
		id: 'a',
		title: 'New comment',
		body: 'Ada replied to your note',
		timestamp: '2026-06-06T10:00:00Z', // today
		read: false,
		icon: 'D'
	},
	{
		id: 'b',
		title: 'Build passed',
		timestamp: '2026-06-03T09:00:00Z', // earlier
		read: true
	}
];

// The test DOM does not implement the native popover button.
function toggle(newState = 'open') {
	return fireEvent(screen.getByRole('region'), Object.assign(new Event('toggle'), { newState }));
}

describe('NotificationCentre', () => {
	it('renders the bell trigger with an unread-count label', () => {
		render(NotificationCentre, { props: { notifications: items, now: NOW } });
		const trigger = screen.getByRole('button', { name: /Notifications, 1 unread/i });
		expect(trigger).toBeInTheDocument();
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
	});

	it('shows the unread badge with the correct count', () => {
		render(NotificationCentre, { props: { notifications: items, now: NOW } });
		expect(screen.getByText('1')).toBeInTheDocument();
	});

	it('refreshes the local day on reopening without a supplied clock', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		try {
			vi.setSystemTime(new Date(2026, 5, 6, 23, 59));
			render(NotificationCentre, { notifications: [{ ...items[0], timestamp: new Date().toISOString() }] });
			await toggle();
			expect(screen.getByText('Today')).toBeInTheDocument();
			await toggle('closed');
			vi.setSystemTime(new Date(2026, 5, 7, 0, 1));
			await toggle();
			expect(screen.getByText('Earlier')).toBeInTheDocument();
		} finally {
			vi.useRealTimers();
		}
	});

	it('opens the panel and groups notifications by recency', async () => {
		render(NotificationCentre, { props: { notifications: items, now: NOW } });
		const trigger = screen.getByRole('button', { name: /Notifications/i });
		await toggle();
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		expect(screen.getByText('Today')).toBeInTheDocument();
		expect(screen.getByText('Earlier')).toBeInTheDocument();
		expect(screen.getByRole('region', { name: 'Notifications' })).toBeInTheDocument();
	});

	it('does not mark on opening or notify twice for the same read', async () => {
		const onChange = vi.fn();
		render(NotificationCentre, { notifications: items, now: NOW, onChange });
		await toggle();
		expect(onChange).not.toHaveBeenCalled();
		const message = screen.getByRole('button', { name: /^New comment/ });
		await fireEvent.click(message);
		await fireEvent.click(message);
		expect(onChange).toHaveBeenCalledTimes(1);
	});

	it('holds arrivals until requested and leaves hidden messages unread', async () => {
		const onChange = vi.fn();
		const props = { notifications: items, now: NOW, onChange };
		const { rerender } = render(NotificationCentre, props);
		await toggle();
		const arrival = { id: 'c', title: 'A reply', timestamp: NOW, read: false };
		await rerender({ ...props, notifications: [arrival, ...items] });
		expect(screen.getByRole('status')).toHaveTextContent('1 new. A reply. 2 unread');
		expect(screen.queryByRole('button', { name: /^A reply/ })).toBeNull();
		await fireEvent.click(screen.getByText('Mark all as read'));
		expect(onChange.mock.calls[0][0][0].read).toBe(false);
		await fireEvent.click(screen.getByText('Show 1 new'));
		expect(screen.getByRole('button', { name: /^A reply unread/ })).toHaveFocus();
	});

	it('uses a local clock for the supplied instant', async () => {
		render(NotificationCentre, { props: { notifications: items, now: NOW } });
		await toggle();
		const local = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });
		expect(screen.getByText(local.format(new Date(items[0].timestamp)), { normalizer: text => text })).toHaveAttribute('datetime', items[0].timestamp);
	});

	it('marks an item read on click and fires onChange', async () => {
		const onChange = vi.fn();
		render(NotificationCentre, { props: { notifications: items, now: NOW, onChange } });
		await toggle();
		const item = screen.getByRole('button', { name: /^New comment unread/i });
		await fireEvent.click(item);
		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange.mock.calls[0][0].find((n: { id: string }) => n.id === 'a').read).toBe(true);
	});

	it('clears all unread via "Mark all as read"', async () => {
		const onChange = vi.fn();
		render(NotificationCentre, { props: { notifications: items, now: NOW, onChange } });
		await toggle();
		await fireEvent.click(screen.getByRole('button', { name: /Mark all as read/i }));
		expect(onChange).toHaveBeenCalled();
		const last = onChange.mock.calls.at(-1)![0];
		expect(last.every((n: { read: boolean }) => n.read)).toBe(true);
	});

	it('shows the empty state when there are no notifications', async () => {
		render(NotificationCentre, { props: { notifications: [], now: NOW } });
		await toggle();
		expect(screen.getByText(/all caught up/i)).toBeInTheDocument();
	});

	it('moves focus between items and back to the bell on close', async () => {
		render(NotificationCentre, { props: { notifications: items, now: NOW } });
		const trigger = screen.getByRole('button', { name: /Notifications/i });
		await toggle();
		const first = screen.getByRole('button', { name: /^New comment/ });
		const second = screen.getByRole('button', { name: /^Build passed/ });
		expect(first).toHaveFocus();
		await fireEvent.keyDown(first, { key: 'End' });
		expect(second).toHaveFocus();
		await fireEvent.keyDown(second, { key: 'ArrowDown' });
		expect(first).toHaveFocus();
		await toggle('closed');
		expect(trigger).toHaveFocus();
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
	});

	it('moves focus to the remaining item when the focused dismiss button is removed', async () => {
		render(NotificationCentre, { props: { notifications: items, now: NOW } });
		await toggle();
		const button = screen.getByRole('button', { name: 'Dismiss New comment' });
		button.focus();
		await fireEvent.click(button);
		expect(screen.queryByRole('button', { name: 'Dismiss New comment' })).not.toBeInTheDocument();
		expect(screen.getByRole('button', { name: /^Build passed/ })).toHaveFocus();
	});

	it('a held Enter doesn’t press a message, and nothing else on the page changes', async () => {
		render(NotificationCentre, { notifications: items, now: NOW });
		await toggle();
		const message = screen.getByRole('button', { name: /^New comment/ });
		// These give back false when something has stopped the key from working.
		expect(await fireEvent.keyDown(message, { key: 'Enter' })).toBe(true);
		expect(await fireEvent.keyDown(message, { key: 'Enter', repeat: true })).toBe(false);
		expect(await fireEvent.keyDown(document.body, { key: 'Enter', repeat: true })).toBe(true);
	});
});
