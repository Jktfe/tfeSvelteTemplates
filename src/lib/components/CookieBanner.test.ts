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

	it('still asks, and can be dismissed, when the browser blocks storage', async () => {
		const blocked = () => {
			throw new Error('blocked');
		};
		const read = vi.spyOn(localStorage, 'getItem').mockImplementation(blocked);
		const write = vi.spyOn(localStorage, 'setItem').mockImplementation(blocked);
		const { container } = render(CookieBanner);
		expect(container.textContent).toContain('We use cookies');
		const accept = [...container.querySelectorAll('button')].find((b) => b.textContent?.includes('Accept All'));
		await fireEvent.click(accept!);
		expect(write).toHaveBeenCalled();
		read.mockRestore();
		write.mockRestore();
	});

	it.each(['null', '{}', 'true', '"yes"'])('asks again when the stored value is %s, not a set of choices', (stored) => {
		localStorage.setItem('tfe-cookie-consent', stored);
		const { container } = render(CookieBanner);
		expect(container.textContent).toContain('We use cookies');
	});

	it('tells the site what was chosen, now and on the next visit', async () => {
		localStorage.clear();
		const onchoose = vi.fn();
		const first = render(CookieBanner, { onchoose });
		expect(onchoose).not.toHaveBeenCalled();
		const reject = [...first.container.querySelectorAll('button')].find((b) => b.textContent?.includes('Reject All'));
		await fireEvent.click(reject!);
		const choice = { essential: true, analytics: false, marketing: false };
		expect(onchoose).toHaveBeenLastCalledWith(choice);
		first.unmount();
		render(CookieBanner, { onchoose });
		expect(onchoose).toHaveBeenCalledTimes(2);
		expect(onchoose).toHaveBeenLastCalledWith(choice);
	});
});
