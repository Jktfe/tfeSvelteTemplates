/**
 * ============================================================
 * CodeBlock Tests
 * ============================================================
 *
 * 🎯 WHAT THESE COVER
 * Literal text preservation and pure helpers. The browser tests
 * cover selection, copying and keyboard scrolling.
 *
 *   ✓ parseLineRange — single, range, mixed, NaN, dedup,
 *     reversed, whitespace, undefined
 *   ✓ formatLineNumber — padding behaviour across widths
 *   ✓ countLines — LF / CRLF / CR / trailing-newline / empty
 *   ✓ supportsClipboardAPI — env probe stays SSR-safe
 *
 * 💡 TIP: Run `bun run test:ui` for a visual interface.
 * ============================================================
 */

import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import CodeBlock, {
	parseLineRange,
	formatLineNumber,
	countLines,
	supportsClipboardAPI,
} from './CodeBlock.svelte';

// ============================================================
// parseLineRange
// ============================================================

describe('parseLineRange', () => {
	it('parses a single number', () => {
		expect([...parseLineRange('5')]).toEqual([5]);
	});

	it('parses a simple range', () => {
		expect([...parseLineRange('3-6')].sort((a, b) => a - b)).toEqual([3, 4, 5, 6]);
	});

	it('parses a mix of singles and ranges', () => {
		expect([...parseLineRange('1,3-5,8')].sort((a, b) => a - b)).toEqual([1, 3, 4, 5, 8]);
	});

	it('handles whitespace around tokens', () => {
		expect([...parseLineRange('  1 , 3 - 5 , 8  ')].sort((a, b) => a - b)).toEqual([
			1, 3, 4, 5, 8
		]);
	});

	it('deduplicates overlapping ranges', () => {
		const set = parseLineRange('2-4,3-5');
		expect([...set].sort((a, b) => a - b)).toEqual([2, 3, 4, 5]);
	});

	it('normalises reversed ranges', () => {
		expect([...parseLineRange('5-3')].sort((a, b) => a - b)).toEqual([3, 4, 5]);
	});

	it('skips non-numeric tokens silently', () => {
		const set = parseLineRange('1,abc,3');
		expect([...set].sort((a, b) => a - b)).toEqual([1, 3]);
	});

	it('returns an empty set for undefined / null', () => {
		expect(parseLineRange(undefined).size).toBe(0);
		expect(parseLineRange(null).size).toBe(0);
		expect(parseLineRange('').size).toBe(0);
	});

	it('rejects zero and negative numbers (1-based only)', () => {
		expect(parseLineRange('0,-1,2').has(0)).toBe(false);
		expect(parseLineRange('0,-1,2').has(-1)).toBe(false);
		expect(parseLineRange('0,-1,2').has(2)).toBe(true);
	});
});

// ============================================================
// formatLineNumber
// ============================================================

describe('formatLineNumber', () => {
	it('does not pad when total is a single digit', () => {
		expect(formatLineNumber(3, 9)).toBe('3');
	});

	it('pads to two digits when total is two digits', () => {
		expect(formatLineNumber(3, 99)).toBe(' 3');
		expect(formatLineNumber(99, 99)).toBe('99');
	});

	it('pads to three digits when total is three digits', () => {
		expect(formatLineNumber(7, 100)).toBe('  7');
		expect(formatLineNumber(100, 100)).toBe('100');
	});

	it('clamps a zero / negative total to width 1', () => {
		expect(formatLineNumber(5, 0)).toBe('5');
		expect(formatLineNumber(5, -10)).toBe('5');
	});
});

// ============================================================
// countLines
// ============================================================

describe('countLines', () => {
	it('returns 1 for an empty string', () => {
		expect(countLines('')).toBe(1);
	});

	it('counts a single non-empty line as 1', () => {
		expect(countLines('hello')).toBe(1);
	});

	it('counts LF-separated lines', () => {
		expect(countLines('a\nb\nc')).toBe(3);
	});

	it('counts CRLF-separated lines', () => {
		expect(countLines('a\r\nb\r\nc')).toBe(3);
	});

	it('counts CR-separated lines', () => {
		expect(countLines('a\rb\rc')).toBe(3);
	});

	it('drops a single trailing newline (does not add a phantom line)', () => {
		expect(countLines('a\nb\n')).toBe(2);
		expect(countLines('a\r\nb\r\n')).toBe(2);
	});

	it('keeps multiple trailing newlines as separate lines', () => {
		expect(countLines('a\n\n\n')).toBe(3);
	});
});

// ============================================================
// supportsClipboardAPI
// ============================================================

describe('supportsClipboardAPI', () => {
	it('returns a boolean (env-dependent)', () => {
		expect(typeof supportsClipboardAPI()).toBe('boolean');
	});

	it('does not throw when navigator is undefined', () => {
		// We can't easily delete navigator inside jsdom, but the
		// function should never throw regardless of environment.
		expect(() => supportsClipboardAPI()).not.toThrow();
	});
});


it('clips requested line ranges to the actual source before expanding them', () => {
	expect([...parseLineRange('900000000-2,0,4.5', 4)]).toEqual([2, 3, 4]);
});

it('preserves leading and trailing spaces, tabs and final blank lines as literal text', () => {
	vi.stubGlobal('ResizeObserver', class {
		observe() {}
		disconnect() {}
	});
	try {
		const code = '  if ready:\n\tprint("<a>&")  \n\n';
		const { container } = render(CodeBlock, { props: { code, variant: 'lined', language: 'plain' } });
		expect(container.querySelector('code')?.textContent).toBe(code);
		expect(container.querySelector('code a')).toBeNull();
	} finally {
		vi.unstubAllGlobals();
	}
});
