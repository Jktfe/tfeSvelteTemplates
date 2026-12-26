import { describe, expect, it } from 'vitest';
import { fullAddress } from './fullAddress';

const page = new URL('http://demo.test/editor');

describe('fullAddress', () => {
	it('completes our own picture paths', () => {
		expect(fullAddress('/img/demo/london.svg', page)).toBe('http://demo.test/img/demo/london.svg');
	});

	it('leaves a full address alone', () => {
		expect(fullAddress('https://example.com/a.png', page)).toBe('https://example.com/a.png');
	});

	it('hands back a broken saved address instead of crashing the page', () => {
		expect(fullAddress('http://', page)).toBe('http://');
	});
});
