/**
 * Sanitiser tests — the proof that `{@html}` content is sanitised.
 *
 * Every test here feeds a real attack string and asserts on the result.
 * The sanitisers were once no-ops that the docs described as protection,
 * so these tests exist to make sure that cannot happen again unnoticed.
 * Several of the cases came from a review in a real browser, where the
 * library's defaults alone did not stop them.
 */

import { describe, expect, it } from 'vitest';
import { renderMarkdown } from '../utils/markdown';
import { RAW_TEXT_TAGS, sanitizeHTML, sanitizeSVG } from './sanitise';

describe('RAW_TEXT_TAGS', () => {
	it('covers every element whose contents browsers read as raw text or code', () => {
		for (const tag of ['script', 'style', 'textarea', 'title', 'xmp', 'iframe', 'noembed', 'noframes', 'noscript', 'plaintext', 'listing']) {
			expect(RAW_TEXT_TAGS).toContain(tag);
		}
	});
});

describe('sanitizeHTML', () => {
	it('removes script tags together with their contents', () => {
		expect(sanitizeHTML('Hello <script>alert(1)</script>world')).toBe('Hello world');
	});

	it('drops the contents of raw-text elements such as xmp, not just their tags', () => {
		// Found in a browser review: with the library's default list this came
		// back as a live image with its handler intact.
		const attack = '<img src=x onerror="alert(1)">';
		for (const tag of RAW_TEXT_TAGS) {
			const result = sanitizeHTML(`<${tag}>${attack}</${tag}>`);
			expect(result, tag).not.toContain('<img');
			expect(result, tag).not.toContain('onerror');
		}
		// Mixed case and an unclosed tag behave the same way.
		expect(sanitizeHTML('<XMP><img src=x onerror="alert(1)"></XMP>')).not.toContain('onerror');
		expect(sanitizeHTML('<plaintext><img src=x onerror="alert(1)">')).not.toContain('onerror');
	});

	it('strips inline event handlers but keeps the element', () => {
		const result = sanitizeHTML('<img src="https://example.com/a.png" alt="a" onerror="alert(1)">');
		expect(result).toContain('<img');
		expect(result).toContain('src="https://example.com/a.png"');
		expect(result).not.toContain('onerror');
	});

	it('blocks javascript: URLs in links', () => {
		const result = sanitizeHTML('<a href="javascript:alert(1)">click</a>');
		expect(result).not.toContain('javascript:');
		expect(result).toContain('click');
	});

	it('opens external links safely in a new tab', () => {
		const result = sanitizeHTML('<a href="https://example.com">site</a>');
		expect(result).toContain('target="_blank"');
		expect(result).toContain('rel="noopener noreferrer"');
	});

	it('drops iframes, forms and inline styles', () => {
		const result = sanitizeHTML(
			'<iframe src="https://evil.example"></iframe><form action="/x"><input name="a"></form><p style="color:red" onclick="x()">text</p>'
		);
		expect(result).not.toContain('<iframe');
		expect(result).not.toContain('<form');
		expect(result).not.toContain('<input');
		expect(result).not.toContain('style=');
		expect(result).not.toContain('onclick');
		expect(result).toContain('<p>text</p>');
	});

	it('keeps ordinary rich text intact', () => {
		const html = '<h2>Title</h2><p>Some <strong>bold</strong> and <em>italic</em> text.</p><ul><li>one</li></ul>';
		expect(sanitizeHTML(html)).toContain('<strong>bold</strong>');
		expect(sanitizeHTML(html)).toContain('<li>one</li>');
	});

	it('allows images only over http(s) or data', () => {
		expect(sanitizeHTML('<img src="data:image/png;base64,AAAA">')).toContain('data:image/png');
		expect(sanitizeHTML('<img src="javascript:alert(1)">')).not.toContain('javascript:');
	});
});

describe('sanitizeSVG', () => {
	const safeIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M0 0h1v1z" /></svg>';

	it('keeps a normal icon working, including case-sensitive names', () => {
		const result = sanitizeSVG(safeIcon);
		expect(result).toContain('viewBox="0 0 24 24"');
		expect(result).toContain('<path d="M0 0h1v1z"');
		expect(result).toContain('stroke="currentColor"');
	});

	it('removes scripts and event handlers from inside the svg', () => {
		const result = sanitizeSVG(
			'<svg onload="alert(1)"><script>alert(1)</script><circle cx="1" cy="1" r="1" onclick="alert(1)" /></svg>'
		);
		expect(result).not.toContain('onload');
		expect(result).not.toContain('onclick');
		expect(result).not.toContain('script');
		expect(result).not.toContain('alert');
		expect(result).toContain('<circle');
	});

	it('never lets an icon link or load a resource', () => {
		const result = sanitizeSVG(
			'<svg><a href="javascript:alert(1)"><use href="https://evil.example/x.svg#a" xlink:href="#a" /></a><image href="https://evil.example/x.png" /></svg>'
		);
		expect(result).not.toContain('href');
		expect(result).not.toContain('javascript:');
		expect(result).not.toContain('<image');
	});

	// The paint allow-list: values that fetch a resource, in every spelling
	// a browser accepts, must be removed from every drawing attribute.
	const REMOTE = 'http://evil.example/x';
	const FETCHING_VALUES = [
		`url(${REMOTE})`,
		`URL(${REMOTE})`,
		// CSS escapes: both of these read as `url(` to a browser.
		`u\\72l(${REMOTE})`,
		`\\75rl(${REMOTE})`,
		`url(#a) url(${REMOTE})`,
		`url(#a${REMOTE})`,
		`url/**/(${REMOTE})`,
		`image-set('${REMOTE}' 1x)`,
		`-webkit-image-set(url(${REMOTE}) 1x)`,
		`cross-fade(url(${REMOTE}),red)`,
		`src('${REMOTE}')`,
		// Hidden one or two functions deep: whatever sits inside an allowed
		// function is held to the same allow-list.
		`var(--x, url(${REMOTE}))`,
		`var(--x,url(${REMOTE}))`,
		`calc(url(${REMOTE}))`,
		`var(--x, image-set('${REMOTE}' 1x))`,
		`var(--x, var(--y, url(${REMOTE})))`,
		`max(1px, url(${REMOTE}))`,
		`var(--x, src('${REMOTE}'))`,
		`rgb(1 2 3) url(${REMOTE})`,
		`var(--x, u\\72l(${REMOTE}))`,
		`var(--x, URL ( ${REMOTE} ))`
	];
	const DRAWING_ATTRIBUTES = ['fill', 'stroke', 'mask', 'clip-path', 'marker-end', 'filter'];

	it.each(DRAWING_ATTRIBUTES)('removes every fetching value from %s', (attribute) => {
		for (const value of FETCHING_VALUES) {
			const result = sanitizeSVG(`<svg><path ${attribute}="${value.replace(/"/g, '&quot;')}" d="M0 0" /></svg>`);
			expect(result, `${attribute}="${value}"`).not.toContain('evil.example');
			expect(result, `${attribute}="${value}"`).not.toMatch(/url\((?!\s*#)/i);
		}
	});

	it('keeps every value an icon really uses', () => {
		const kept = [
			'url(#gradient-1)',
			'url( #a )',
			'url(#a) red',
			'none',
			'currentColor',
			'#fff',
			'red',
			'rgb(1, 2, 3)',
			'rgb(1 2 3 / 0.5)',
			'hsl(120 100% 50%)',
			'oklch(0.7 0.1 200)',
			'var(--accent)',
			'calc(50% - 2px)',
			'calc(var(--size) * 2)',
			'matrix(1 0 0 1 0 0)',
			'translate(1 2) rotate(45 12 12)',
			'scale(2) skewX(10)',
			'var(--a, var(--b))',
			'var(--a, url(#g))',
			'clamp(1px, var(--w), 4px)',
			'oklch(60% 0.1 200)',
			'1 2'
		];
		for (const value of kept) {
			const result = sanitizeSVG(`<svg><path fill="${value}" transform="translate(1 2)" d="M1 1a2 2 0 0 1 3-4z" stroke-dasharray="1 2" viewBox="0 0 24 24" /></svg>`);
			expect(result, value).toContain(`fill="${value}"`);
		}
	});

	it('leaves labels alone: a label may contain brackets', () => {
		const result = sanitizeSVG('<svg role="img" aria-label="Save (draft)"><path d="M0 0" /></svg>');
		expect(result).toContain('aria-label="Save (draft)"');
		expect(result).toContain('role="img"');
	});

	it('decides long, adversarial values quickly', () => {
		// A pattern that can only match each character one way stays linear.
		// A catastrophic pattern would take minutes here, not milliseconds.
		const start = performance.now();
		sanitizeSVG(`<svg><path fill="${'a'.repeat(50000)}(" /></svg>`);
		sanitizeSVG(`<svg><path fill="${'calc('.repeat(2000)}" /></svg>`);
		sanitizeSVG(`<svg><path fill="${'var(var('.repeat(8000)}" /></svg>`);
		sanitizeSVG(`<svg><path fill="var(${'var(a)'.repeat(9000)})" /></svg>`);
		expect(performance.now() - start).toBeLessThan(500);
	});

	it('drops foreignObject, which can smuggle HTML into an svg', () => {
		const result = sanitizeSVG('<svg><foreignObject><img src="x" onerror="alert(1)"></foreignObject></svg>');
		expect(result).not.toContain('foreignObject');
		expect(result).not.toContain('<img');
		expect(result).not.toContain('onerror');
	});

	it('drops the contents of raw-text elements hidden inside the svg', () => {
		for (const tag of RAW_TEXT_TAGS) {
			const result = sanitizeSVG(`<svg><${tag}><img src=x onerror="alert(1)"></${tag}></svg>`);
			expect(result, tag).not.toContain('<img');
			expect(result, tag).not.toContain('onerror');
		}
	});

	it('keeps gradients and clip paths, which icons often rely on', () => {
		const result = sanitizeSVG(
			'<svg><defs><linearGradient id="g"><stop offset="0" stop-color="red" /></linearGradient><clipPath id="c"><rect x="0" y="0" width="1" height="1" /></clipPath></defs><path d="M0 0" clip-path="url(#c)" /></svg>'
		);
		expect(result).toContain('<linearGradient id="g">');
		expect(result).toContain('stop-color="red"');
		expect(result).toContain('<clipPath id="c">');
		expect(result).toContain('clip-path="url(#c)"');
	});
});

describe('the markdown pipeline shares the same raw-text protection', () => {
	it('does not let an image inside xmp through a markdown block', () => {
		const html = renderMarkdown('<xmp><img src=x onerror="alert(1)"></xmp>');
		expect(html).not.toContain('<img');
		expect(html).not.toContain('onerror');
	});
});
