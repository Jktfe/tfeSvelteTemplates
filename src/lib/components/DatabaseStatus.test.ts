/**
 * ============================================================
 * DatabaseStatus Tests
 * ============================================================
 *
 * Covers:
 *   ✓ Derives status from usingDatabase when no source is given
 *   ✓ Uses explicit `source` prop to override the derived status
 *   ✓ Renders the correct label per status (database/fallback/error/static)
 *   ✓ Exposes an accessible status live region
 *   ✓ Sets the title/message attribute
 *   ✓ Appends extra `class` to the container
 *
 * Run:
 *   bun run test -- DatabaseStatus
 * ============================================================
 */

import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import DatabaseStatus from './DatabaseStatus.svelte';

function pillFrom(container: HTMLElement) {
	return container.querySelector('.database-status') as HTMLElement;
}

describe('DatabaseStatus', () => {
	it('derives "database" status when usingDatabase=true', () => {
		const { container } = render(DatabaseStatus, { usingDatabase: true });
		const pill = pillFrom(container);
		expect(pill.classList.contains('connected')).toBe(true);
		expect(pill.classList.contains('fallback')).toBe(false);
	});

	it('derives "fallback" status when usingDatabase=false', () => {
		const { container } = render(DatabaseStatus, { usingDatabase: false });
		const pill = pillFrom(container);
		expect(pill.classList.contains('fallback')).toBe(true);
	});

	it('prefers an explicit source over the derived status', () => {
		const { container } = render(DatabaseStatus, {
			usingDatabase: true,
			source: 'static'
		});
		const pill = pillFrom(container);
		expect(pill.classList.contains('static')).toBe(true);
		expect(pill.classList.contains('connected')).toBe(false);
	});

	it('renders the correct label for error state', () => {
		const { getByText } = render(DatabaseStatus, {
			usingDatabase: true,
			source: 'error'
		});
		expect(getByText(/Database Error/)).toBeTruthy();
	});

	it('renders the correct label for static state', () => {
		const { getByText } = render(DatabaseStatus, {
			usingDatabase: true,
			source: 'static'
		});
		expect(getByText('Static Demo Data')).toBeTruthy();
	});

	it('renders the correct label for database state', () => {
		const { getByText } = render(DatabaseStatus, { usingDatabase: true });
		expect(getByText('Database Connected')).toBeTruthy();
	});

	it('exposes an accessible status live region', () => {
		const { container } = render(DatabaseStatus, { usingDatabase: true });
		const pill = pillFrom(container);
		expect(pill.getAttribute('role')).toBe('status');
		expect(pill.getAttribute('aria-live')).toBe('polite');
	});

	it('sets the title from the message prop', () => {
		const { container } = render(DatabaseStatus, {
			usingDatabase: false,
			message: 'Using local fixtures'
		});
		const pill = pillFrom(container);
		expect(pill.getAttribute('title')).toBe('Using local fixtures');
	});

	it('appends extra class to the container', () => {
		const { container } = render(DatabaseStatus, {
			usingDatabase: false,
			class: 'footer-pill'
		});
		const pill = pillFrom(container);
		expect(pill.classList.contains('footer-pill')).toBe(true);
	});
});
