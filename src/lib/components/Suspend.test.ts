/**
 * ============================================================
 * Suspend Tests
 * ============================================================
 *
 * A Svelte 5 async boundary. Verifies the three branches
 * (pending / then / catch) + retry, using the component's
 * DEFAULT slots so no JSX/custom-slot authoring is needed in a
 * .ts file (custom slots belong in component files, not here).
 *
 * Run: bun run test -- Suspend
 * ============================================================
 */

import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import Suspend from './Suspend.svelte';

// [CR] The `{#await}` settles on a microtask; flush so the then/catch
// branch has mounted before we assert on it.
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('Suspend', () => {
	it('renders the default skeleton while pending (aria-busy)', async () => {
		const never = new Promise<never>(() => {});
		const { container } = render(Suspend, { props: { source: never } });
				// pending branch mounts a wrapper that advertises an a11y "busy" state
		expect(container.querySelector('[aria-busy="true"]')).toBeTruthy();
	});

	it('renders the resolved value on then (default echo, no children slot)', async () => {
		const { container } = render(Suspend, { props: { source: Promise.resolve('loaded-data') } });
		await flush();
		expect(screen.getByText('loaded-data')).toBeInTheDocument();
		expect(container.querySelector('[aria-busy="true"]')).toBeNull();
	});

	it('renders the default error + a focusable Retry button on catch', async () => {
		const { container } = render(Suspend, { props: { source: Promise.reject(new Error('boom')) } });
		await flush();
		expect(container.querySelector('[role="alert"]')).toBeTruthy();
		expect(screen.getByText(/Something went wrong: boom/)).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
	});

	it('recovers after a rejected attempt when Retry is clicked (getter source)', async () => {
				// [CR] getter flips fail→resolve; Retry re-invokes it through toPromise.
		let fail = true;
		const source = () => (fail ? Promise.reject(new Error('boom')) : Promise.resolve('recovered'));
		const { container } = render(Suspend, { props: { source: source as unknown as Promise<unknown> } });
		await flush();
				// first attempt rejected → error + retry visible
		expect(container.querySelector('[role="alert"]')).toBeTruthy();
		const retry = screen.getByRole('button', { name: 'Retry' });
		fail = false; // make the next attempt succeed
		await userEvent.click(retry);
		await flush();
		expect(screen.getByText('recovered')).toBeInTheDocument();
	});

	it('lands another rejection on the catch branch with its message', async () => {
		const { container } = render(Suspend, { props: { source: Promise.reject(new Error('late-fail')) } });
		await flush();
		expect(container.querySelector('[role="alert"]')).toBeTruthy();
		expect(await screen.findByText(/late-fail/)).toBeInTheDocument();
	});
});
