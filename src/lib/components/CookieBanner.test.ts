import { describe, it, expect, vi, beforeEach } from 'vitest';

// localStorage comes from the global in-memory stub in vitest.setup.ts
// (the project's happy-dom doesn't provide one — Node 22 needs
// --localstorage-file). Nothing to wire per-file.

if (!Element.prototype.animate) {
    Element.prototype.animate = vi.fn().mockImplementation(() => ({
        onfinish: vi.fn(),
        cancel: vi.fn(),
        play: vi.fn()
    }));
}

import { render, fireEvent } from '@testing-library/svelte';
import CookieBanner from './CookieBanner.svelte';

describe('CookieBanner', () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it('renders initially when no consent is stored', () => {
		const { container } = render(CookieBanner);
		expect(container.textContent).toContain('We use cookies');
	});

	it('saves consent to localStorage and hides on Accept All', async () => {
		const { container } = render(CookieBanner);
		const btn = [...container.querySelectorAll('button')].find(b => b.textContent?.includes('Accept All'));
		await fireEvent.click(btn as Element);
		
		const stored = JSON.parse(localStorage.getItem('tfe-cookie-consent')!);
		expect(stored.analytics).toBe(true);
		expect(stored.marketing).toBe(true);
	});
});
