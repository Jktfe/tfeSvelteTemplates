/**
 * Sanitising HTML and SVG for `{@html}`
 *
 * This is the only place that decides what markup is safe to hand to
 * Svelte's `{@html}`. It runs on the server *and* in the browser, which
 * matters: markup rendered on the server is kept as-is when the page
 * hydrates, so a sanitiser that only ran in the browser would leave
 * server-rendered content unchecked.
 *
 * We use `sanitize-html` (already a dependency for the markdown pipeline)
 * because it needs no DOM: it parses the markup itself. DOMPurify would
 * need a window, which the server does not have.
 *
 * This file is kept apart from `$lib/utils` and `$lib/htmlUtils` so that
 * code which only needs `escapeHtml` or `cn()` does not pull the
 * sanitiser (and its parser) into its bundle.
 */

import sanitizeHtml from 'sanitize-html';
import { escapeHtml } from './htmlUtils';

/**
 * Elements whose *contents* are discarded when the element is removed.
 *
 * Normally a removed tag keeps its text (`<article>Hello</article>` leaves
 * "Hello"). These elements are different: browsers read their contents as
 * raw text, so the text is really markup or code, and keeping it would
 * hand the browser something unexpected. `<xmp>` is the classic example:
 * with the library's default list, `<xmp><img src=x onerror=alert(1)></xmp>`
 * comes out as a live image with its handler intact.
 *
 * The library's own default covers only script, style, textarea and option,
 * so we spell the full list out and share it with the markdown sanitiser.
 */
export const RAW_TEXT_TAGS: readonly string[] = [
	'script', 'style',
	'textarea', 'title',
	'xmp', 'listing', 'plaintext',
	'iframe', 'noembed', 'noframes', 'noscript'
];

/**
 * Attributes that carry words for people, not drawing instructions. The
 * paint allow-list below is not applied to them: a rule that refuses
 * parentheses (rightly, for a drawing value) would reject a perfectly
 * good label such as "Save (draft)".
 */
const TEXT_ATTRIBUTES: ReadonlySet<string> = new Set([
	'role', 'title',
	'aria-label', 'aria-labelledby', 'aria-describedby',
	'aria-valuetext', 'aria-placeholder'
]);

/**
 * The shapes a drawing value may take. Anything that does not match is
 * removed with its attribute.
 *
 *   - a reference to an element in the same document: `url(#gradient-1)`,
 *     optionally followed by a fallback colour (`url(#a) red`);
 *   - one of the functions an icon actually uses: colours (`rgb()`,
 *     `hsl()`, `oklch()` …), `var()`, the maths functions (`calc()`,
 *     `min()`, `max()`, `clamp()`) and the transform functions. A function
 *     may contain other allowed functions, so `calc(var(--size) * 2)` and
 *     `clamp(1px, var(--w), 4px)` work — but whatever sits inside an
 *     allowed function is held to this same list, so `var(--x, url(https://…))`
 *     and `var(--x, image-set(…))` are refused exactly like a bare
 *     `url(https://…)`;
 *   - anything else made of ordinary characters: a colour name or hex
 *     code, a number with a unit, a path, a keyword such as `none`.
 *
 * A value is refused if it contains a backslash, which is how CSS spells
 * a character in disguise (`u\72l(` and `\75rl(` both mean `url(` to a
 * browser), or any other function, because the other functions are the
 * ones that fetch: `image-set()`, `src()`, `cross-fade()`, `paint()`.
 * A parenthesis that is not part of an allowed function is refused too.
 *
 * Listing what is allowed, rather than looking for bad spellings, is the
 * point: a deny-list only catches the spellings we thought of.
 *
 * Each alternative starts with a different character, so there is only
 * one way to match any position and the pattern stays linear on long,
 * adversarial input (a 50,000-character value takes a few milliseconds).
 */

/** Function names an icon may use: colours, var(), maths and transforms. */
const ALLOWED_FUNCTIONS =
	'rgba?|hsla?|hwb|oklch|oklab|lab|lch|color|light-dark|var|calc|min|max|clamp|matrix(?:3d)?|translate(?:X|Y|3d)?|scale(?:X|Y|3d)?|rotate(?:X|Y|Z|3d)?|skew(?:X|Y)?|perspective';

/** `url(#id)`: a reference to an element in the same document, nothing else. */
const LOCAL_REFERENCE = String.raw`url\(\s*#[\w:.-]+\s*\)`;

/** What may sit inside an allowed function: a local reference, a function with plain content, or an ordinary character. */
const INNER = String.raw`(?:${LOCAL_REFERENCE}|(?:${ALLOWED_FUNCTIONS})\([^()\\]*\)|[^()\\])*`;

const SAFE_DRAWING_VALUE = new RegExp(
	String.raw`^(?:${LOCAL_REFERENCE}|(?:${ALLOWED_FUNCTIONS})\(${INNER}\)|[^()\\])*$`,
	'i'
);

/**
 * Applied to every SVG element before the attribute allow-list: each
 * drawing attribute whose value is not on the allow-list is dropped.
 */
function keepOnlyDrawingValues(tagName: string, attribs: Record<string, string>) {
	const next: Record<string, string> = {};
	for (const [name, value] of Object.entries(attribs)) {
		if (!TEXT_ATTRIBUTES.has(name) && !SAFE_DRAWING_VALUE.test(value)) continue;
		next[name] = value;
	}
	return { tagName, attribs: next };
}

// ---------------------------------------------------------------------------
// HTML — rich text that arrives as a prop, such as a grid cell renderer
// ---------------------------------------------------------------------------

/**
 * The tags and attributes `sanitizeHTML` lets through: "rich text, not a web
 * page". Headings, paragraphs, lists, links, images and tables are fine;
 * scripts, forms, iframes, inline event handlers and inline styles are not.
 */
const HTML_OPTIONS: sanitizeHtml.IOptions = {
	allowedTags: [
		'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
		'p', 'br', 'hr',
		'ul', 'ol', 'li',
		'blockquote', 'pre', 'code',
		'a', 'strong', 'em', 'b', 'i', 'u', 's', 'del', 'ins',
		'table', 'thead', 'tbody', 'tr', 'th', 'td',
		'img', 'figure', 'figcaption',
		'span', 'div',
		'sup', 'sub', 'mark', 'abbr', 'kbd'
	],
	allowedAttributes: {
		// `class` lets callers style their own rich text; everything else is
		// limited to the attributes a tag genuinely needs.
		'*': ['class', 'title'],
		a: ['href', 'target', 'rel'],
		img: ['src', 'alt', 'width', 'height', 'loading'],
		td: ['colspan', 'rowspan', 'align'],
		th: ['colspan', 'rowspan', 'align', 'scope']
	},
	// Links may only point at these schemes, which rules out `javascript:`.
	allowedSchemes: ['http', 'https', 'mailto', 'tel'],
	// Images may also be embedded as `data:` URIs.
	allowedSchemesByTag: { img: ['http', 'https', 'data'] },
	// Block protocol-relative URLs (`//evil.example`), which inherit the page's scheme.
	allowProtocolRelative: false,
	// Drop the contents of raw-text elements along with the tags (see RAW_TEXT_TAGS).
	nonTextTags: [...RAW_TEXT_TAGS],
	transformTags: {
		// Open external links in a new tab, and make sure the new tab cannot
		// reach back into this one through `window.opener`.
		a: (tagName, attribs) => {
			const next: Record<string, string> = { ...attribs };
			if (next.href && /^https?:/i.test(next.href)) {
				next.target = '_blank';
				next.rel = 'noopener noreferrer';
			}
			return { tagName, attribs: next };
		}
	}
};

/**
 * Sanitise an HTML fragment so it is safe to render with `{@html}`.
 *
 * Use this when a prop is allowed to contain markup (for example a grid
 * cell renderer). When a prop is plain text, render it as `{text}`
 * instead; Svelte escapes text automatically and no sanitising is needed.
 *
 * @param html - Raw HTML string
 * @returns Sanitised HTML, safe for `{@html}`
 */
export function sanitizeHTML(html: string): string {
	try {
		return sanitizeHtml(html, HTML_OPTIONS);
	} catch {
		// If the parser chokes on the input, fail closed: show the markup as
		// literal text rather than risk rendering it.
		return escapeHtml(html);
	}
}

// ---------------------------------------------------------------------------
// SVG — icon markup that arrives as a prop
// ---------------------------------------------------------------------------

/**
 * The SVG elements and attributes `sanitizeSVG` lets through: enough to draw
 * an icon, nothing that can fetch a resource, run script or react to events.
 *
 * `href` is deliberately absent. It is how SVG loads external resources and
 * how `javascript:` URLs travel, and an icon never needs it.
 *
 * The parser runs in XML mode so that SVG's case-sensitive names survive:
 * `viewBox`, `linearGradient` and `clipPath` would otherwise be lowercased
 * and stop working.
 */
const SVG_OPTIONS: sanitizeHtml.IOptions = {
	allowedTags: [
		'svg', 'g', 'defs', 'symbol', 'use', 'title', 'desc',
		'path', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'rect',
		'text', 'tspan', 'textPath',
		'linearGradient', 'radialGradient', 'stop',
		'clipPath', 'mask', 'pattern', 'marker'
	],
	allowedAttributes: {
		'*': [
			'viewBox', 'width', 'height', 'x', 'y', 'x1', 'x2', 'y1', 'y2',
			'cx', 'cy', 'r', 'rx', 'ry', 'd', 'points',
			'transform',
			'fill', 'fill-rule', 'fill-opacity',
			'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-opacity', 'stroke-miterlimit',
			'opacity', 'class', 'id', 'role', 'aria-label', 'aria-hidden',
			'offset', 'stop-color', 'stop-opacity', 'gradientUnits', 'gradientTransform',
			'clip-path', 'clip-rule', 'mask', 'marker-start', 'marker-mid', 'marker-end', 'markerWidth', 'markerHeight', 'refX', 'refY', 'orient',
			'text-anchor', 'dominant-baseline', 'font-size', 'font-weight', 'font-family',
			'preserveAspectRatio', 'overflow', 'version'
		]
	},
	// Not allowed: on* handlers, style, href, xlink:href, script, foreignObject.
	// Removed tags keep their text, except the raw-text elements (RAW_TEXT_TAGS).
	disallowedTagsMode: 'discard',
	nonTextTags: [...RAW_TEXT_TAGS],
	// Drawing values must match the allow-list in SAFE_DRAWING_VALUE (text
	// attributes such as aria-label are exempt). Runs before the attribute
	// allow-list, so a value that survives is still checked against the list.
	transformTags: { '*': keepOnlyDrawingValues },
	parser: { xmlMode: true }
};

/**
 * Sanitise an SVG icon so it is safe to render with `{@html}`.
 *
 * Use this when a prop accepts SVG markup, such as a SpeedDial action icon.
 * Emoji and plain text need no sanitising: render them as `{text}`.
 *
 * @param svg - Raw SVG markup
 * @returns Sanitised SVG, safe for `{@html}`
 */
export function sanitizeSVG(svg: string): string {
	try {
		return sanitizeHtml(svg, SVG_OPTIONS);
	} catch {
		// Fail closed: never fall back to rendering the raw markup.
		return escapeHtml(svg);
	}
}
