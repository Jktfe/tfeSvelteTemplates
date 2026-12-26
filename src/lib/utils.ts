import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Generate a reasonably-unique DOM id.
 * Prefers `crypto.randomUUID()` for a stable, collision-resistant token that is
 * consistent whether it runs during SSR or on the client. Falls back to a
 * timestamp+random suffix for environments without Web Crypto (older SSR
 * runtimes). Use for `id`/`aria-controls`/`aria-labelledby` wiring so SSR and
 * hydration don't disagree about element ids.
 *
 * @param prefix - Optional namespace, e.g. 'combobox' -> 'combobox-…'
 * @returns A unique id string
 */
export function uniqueId(prefix = 'uid'): string {
	const cryptoObj = globalThis.crypto;
	const token =
		cryptoObj && typeof cryptoObj.randomUUID === 'function'
			? cryptoObj.randomUUID()
			: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
	return `${prefix}-${token}`;
}

/**
 * Merge Tailwind CSS classes with clsx
 * Handles conditional classes and removes duplicates
 */
export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

/**
 * Re-export escapeHtml from htmlUtils for backward compatibility.
 * Lives in its own file so server-only callers can import it without
 * pulling in any sanitiser dependency.
 */
export { escapeHtml } from './components/htmlUtils';

/**
 * Sanitise HTML for `{@html}` rendering (for example a grid cell renderer).
 * The real implementation, its allow-list and the reasoning live in
 * sanitise.ts. This re-export keeps the existing call sites working.
 */
export { sanitizeHTML, sanitizeSVG } from './components/sanitise';

/**
 * Re-export calculateMapBounds from mapUtils for backward compatibility.
 * Lives in its own file so server-only callers can import it without
 * pulling in any sanitiser dependency.
 */
export { calculateMapBounds } from './mapUtils';
