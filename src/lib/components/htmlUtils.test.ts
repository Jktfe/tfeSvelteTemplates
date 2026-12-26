import { describe, it, expect } from 'vitest';
import { escapeHtml } from './htmlUtils';

describe('escapeHtml', () => {
	it('escapes < and > characters', () => {
		expect(escapeHtml('<div>')).toBe('&lt;div&gt;');
	});

	it('escapes ampersand', () => {
		expect(escapeHtml('a & b')).toBe('a &amp; b');
	});

	it('escapes both quote styles', () => {
		expect(escapeHtml(`"hello" 'world'`)).toBe('&quot;hello&quot; &#39;world&#39;');
	});

	it('returns empty string unchanged', () => {
		expect(escapeHtml('')).toBe('');
	});

	it('leaves non-special characters alone', () => {
		expect(escapeHtml('Hello, world!')).toBe('Hello, world!');
	});
});
