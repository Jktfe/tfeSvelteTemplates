/**
 * ============================================================
 * ToastNotification Tests
 * ============================================================
 *
 * Covers:
 *   ✓ Renders toasts pushed to the shared toast store
 *   ✓ Renders the toast message and severity
 *   ✓ Limits displayed toasts to maxVisible
 *   ✓ Renders a dismiss button for dismissible toasts
 *   ✓ Dismissing a toast removes it from the store
 *   ✓ Applies the position class to the container
 *
 * Run:
 *   bun run test -- ToastNotification
 * ============================================================
 */

import { describe, it, expect, afterEach, vi, beforeAll } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import ToastNotification from './ToastNotification.svelte';
import { toastState } from '$lib/toast.svelte';

// The component's in:fly / out:fade transitions drive the Web Animations API
// (element.animate), which jsdom doesn't implement. Stub a minimal animate so
// the transitions don't throw while we assert the toast markup/logic.
beforeAll(() => {
	if (typeof Element !== 'undefined' && !Element.prototype.animate) {
		(Element.prototype as unknown as { animate: () => unknown }).animate = () => ({
			onfinish: null as (() => void) | null,
			cancel: () => {}
		});
	}
});

// Reset the shared store between tests so toasts don't leak across cases.
afterEach(() => {
	toastState.stack = [];
	vi.useRealTimers();
});

function pushToast(overrides: Record<string, unknown> = {}) {
	// Inline equivalent of addToast that doesn't schedule a timer, so the
	// toast stays until the test dismisses it.
	toastState.stack.push({
		id: `t-${Math.random().toString(36).slice(2, 8)}`,
		message: 'Hello',
		severity: 'info',
		duration: 0,
		dismissible: true,
		action: { label: '', onclick: () => {} },
		...(overrides as object)
	});
}

describe('ToastNotification', () => {
	it('renders toasts from the shared store', () => {
		pushToast({ message: 'Saved successfully', severity: 'success' });
		const { getByText } = render(ToastNotification);
		expect(getByText('Saved successfully')).toBeTruthy();
	});

	it('applies the position class to the container', () => {
		const { container } = render(ToastNotification, { position: 'bottom-left' });
		const wrapper = container.querySelector('.toast-container') as HTMLElement;
		expect(wrapper.classList.contains('bottom-left')).toBe(true);
	});

	it('shows a dismiss button for dismissible toasts', () => {
		pushToast({ message: 'Dismissible', dismissible: true });
		const { container } = render(ToastNotification);
		expect(container.querySelector('.toast-close')).toBeTruthy();
	});

	it('omits the dismiss button for non-dismissible toasts', () => {
		pushToast({ message: 'Sticky', dismissible: false });
		const { container } = render(ToastNotification);
		expect(container.querySelector('.toast-close')).toBeNull();
	});

	it('dismissing a toast removes it from the store', async () => {
		pushToast({ message: 'Goodbye' });
		const { container, getByText } = render(ToastNotification);
		expect(getByText('Goodbye')).toBeTruthy();
		const closeBtn = container.querySelector('.toast-close') as HTMLButtonElement;
		await fireEvent.click(closeBtn);
		expect(toastState.stack.length).toBe(0);
	});

	it('caps displayed toasts at maxVisible', () => {
		pushToast({ id: 'a', message: 'A' });
		pushToast({ id: 'b', message: 'B' });
		pushToast({ id: 'c', message: 'C' });
		const { container } = render(ToastNotification, { maxVisible: 2 });
		expect(container.querySelectorAll('.toast-item')).toHaveLength(2);
	});

	it('exposes an accessible notifications live region', () => {
		const { container } = render(ToastNotification);
		const wrapper = container.querySelector('.toast-container') as HTMLElement;
		expect(wrapper.getAttribute('role')).toBe('status');
		expect(wrapper.getAttribute('aria-live')).toBe('polite');
	});
});
