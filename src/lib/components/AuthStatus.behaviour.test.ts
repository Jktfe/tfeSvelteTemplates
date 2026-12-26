/**
 * ============================================================
 * AuthStatus Tests
 * ============================================================
 *
 * Covers:
 *   ✓ Renders 'configured' pill when isConfigured=true
 *   ✓ Renders 'demo-mode' pill when isConfigured=false
 *   ✓ Shows the correct label text per mode
 *   ✓ Emits an accessible status live region
 *   ✓ Applies extra `class` to the container
 *
 * Run:
 *   bun run test -- AuthStatus
 * ============================================================
 */

import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import AuthStatus from './AuthStatus.svelte';

describe('AuthStatus', () => {
	it('renders the configured pill when isConfigured=true', () => {
		const { container } = render(AuthStatus, { isConfigured: true });
		const pill = container.querySelector('.auth-status') as HTMLElement;
		expect(pill).toBeTruthy();
		expect(pill.classList.contains('configured')).toBe(true);
		expect(pill.classList.contains('demo-mode')).toBe(false);
	});

	it('renders the demo-mode pill when isConfigured=false', () => {
		const { container } = render(AuthStatus, { isConfigured: false });
		const pill = container.querySelector('.auth-status') as HTMLElement;
		expect(pill.classList.contains('demo-mode')).toBe(true);
		expect(pill.classList.contains('configured')).toBe(false);
	});

	it('shows the correct label for configured mode', () => {
		const { getByText } = render(AuthStatus, { isConfigured: true });
		expect(getByText('Auth Enabled')).toBeTruthy();
	});

	it('shows the correct label for demo mode', () => {
		const { getByText } = render(AuthStatus, { isConfigured: false });
		expect(getByText('Auth Offline')).toBeTruthy();
	});

	it('exposes an accessible status region with polite live updates', () => {
		const { container } = render(AuthStatus, { isConfigured: true });
		const pill = container.querySelector('.auth-status') as HTMLElement;
		expect(pill.getAttribute('role')).toBe('status');
		expect(pill.getAttribute('aria-live')).toBe('polite');
	});

	it('appends extra class to the container', () => {
		const { container } = render(AuthStatus, {
			isConfigured: true,
			class: 'nav-pill'
		});
		const pill = container.querySelector('.auth-status') as HTMLElement;
		expect(pill.classList.contains('nav-pill')).toBe(true);
	});
});
