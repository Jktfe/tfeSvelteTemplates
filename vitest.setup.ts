/**
 * ============================================================
 * Vitest Setup File
 * ============================================================
 *
 * This file runs before every test. It sets up:
 *   - DOM matchers (toBeInTheDocument, toHaveClass, etc.)
 *   - Automatic cleanup after each test
 *   - Any global mocks we might need
 *
 * Think of this as the "get the testing room ready" step!
 *
 * ============================================================
 */

import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/svelte';
import { afterEach, vi } from 'vitest';

// happy-dom in this stack doesn't expose a working localStorage (Node 22's
// built-in needs --localstorage-file), so provide a tiny in-memory Storage
// for every test. Persistence components (CookieBanner, RecentlyViewed,
// volume prefs…) get a deterministic store without per-file stubs.
class MemoryStorage {
	private map = new Map<string, string>();
	getItem(key: string) {
		return this.map.has(key) ? this.map.get(key)! : null;
	}
	setItem(key: string, value: string) {
		this.map.set(key, String(value));
	}
	removeItem(key: string) {
		this.map.delete(key);
	}
	clear() {
		this.map.clear();
	}
	get length() {
		return this.map.size;
	}
	key(index: number) {
		return [...this.map.keys()][index] ?? null;
	}
}
if (typeof globalThis.localStorage === 'undefined') {
	vi.stubGlobal('localStorage', new MemoryStorage());
}

// Clean up the DOM after each test
// This prevents tests from accidentally affecting each other
afterEach(() => {
	cleanup();
});

// Mock matchMedia for components that check for reduced motion
// Some of our components respect prefers-reduced-motion, so we need this
Object.defineProperty(window, 'matchMedia', {
	writable: true,
	value: (query: string) => ({
		matches: false,
		media: query,
		onchange: null,
		addListener: () => {},
		removeListener: () => {},
		addEventListener: () => {},
		removeEventListener: () => {},
		dispatchEvent: () => false
	})
});

// Mock ResizeObserver (used by some components for responsive behaviour)
global.ResizeObserver = class ResizeObserver {
	observe() {}
	unobserve() {}
	disconnect() {}
};
