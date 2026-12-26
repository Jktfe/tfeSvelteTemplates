import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// The site serves its own copies of its three typefaces, so no visitor's browser has to
// ask Google for them. These checks stop a Google link creeping back in, and make sure every
// file the CSS names is really there, with the licence text beside it.
const css = readFileSync(resolve('src/app.css'), 'utf8');

describe('own copies of the fonts', () => {
	it('never asks another website for a font', () => {
		expect(css).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
		expect(readFileSync(resolve('src/app.html'), 'utf8')).not.toMatch(/googleapis|gstatic/);
	});

	it('declares Anton, IBM Plex Sans and IBM Plex Mono', () => {
		for (const family of ['Anton', 'IBM Plex Sans', 'IBM Plex Mono']) {
			expect(css).toContain(`font-family: '${family}'`);
		}
	});

	it('has every font file the CSS points at', () => {
		const files = [...css.matchAll(/url\('(\/fonts\/[^']+)'\)/g)].map((m) => m[1]);
		expect(files.length).toBeGreaterThanOrEqual(4);
		for (const file of files) expect(existsSync(resolve('static' + file)), file).toBe(true);
	});

	it('keeps the licence texts next to the fonts', () => {
		for (const name of ['Anton-OFL.txt', 'IBM-Plex-OFL.txt']) {
			const text = readFileSync(resolve('static/fonts', name), 'utf8');
			expect(text).toContain('SIL OPEN FONT LICENSE Version 1.1');
		}
	});
});
