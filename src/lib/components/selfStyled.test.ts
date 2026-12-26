import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Components whose whole look lives in their own <style> block, named with
 * plain class names, so they work with or without Tailwind. A Tailwind utility
 * left in the markup would pass the paste test (it compiles) and then look
 * wrong in a fresh app without Tailwind, so this test catches it first.
 */
const SELF_STYLED = [
	'ExpandingCard',
	'GlobePresence',
	'LinkImageHover',
	'MagicCard',
	'SwishButton'
];

/** Tailwind utility prefixes; a token that starts with one and then a value is a utility. */
const UTILITY_PREFIX =
	/^(?:[a-z0-9-]+:)*(?:-?(?:m|p|px|py|pt|pb|pl|pr|mx|my|mt|mb|ml|mr|w|h|size|min-w|min-h|max-w|max-h|gap|gap-x|gap-y|space-x|space-y|top|left|right|bottom|inset|inset-x|inset-y|z|rounded|border|border-t|border-b|border-l|border-r|border-x|border-y|bg|text|font|leading|tracking|items|justify|self|content|place-items|place-content|place-self|flex|grid|col|row|order|object|overflow|overflow-x|overflow-y|opacity|shadow|ring|outline|transition|duration|ease|delay|translate|translate-x|translate-y|scale|scale-x|scale-y|rotate|skew|skew-x|skew-y|origin|cursor|select|resize|list|align|whitespace|break|truncate|line-clamp|underline|decoration|uppercase|lowercase|capitalize|italic|antialiased|touch|pointer-events|sr-only|not-sr-only|visible|invisible|static|fixed|absolute|relative|sticky|block|inline-block|inline-flex|inline-grid|inline|hidden|isolate|aspect|columns|float|clear|fill|stroke|blur|brightness|contrast|drop-shadow|grayscale|hue-rotate|invert|saturate|sepia|backdrop|backdrop-blur|appearance|caret|tab|scroll|snap|will-change|accent|box|box-decoration|divide|divide-x|divide-y|from|via|to|group|peer|container))(?:-|$)/;

/** Tokens a reader could mistake for utilities but that this project uses as its own names. */
const KNOWN_UTILITY_STEMS = new Set(['group', 'peer', 'container', 'block', 'inline', 'flex', 'grid', 'table', 'inline-table', 'contents', 'border', 'rounded', 'shadow', 'filter', 'blur', 'grayscale', 'invert', 'antialiased', 'hidden', 'static', 'fixed', 'absolute', 'relative', 'sticky', 'visible', 'invisible', 'italic', 'underline', 'uppercase', 'lowercase', 'capitalize', 'truncate', 'isolate', 'inline-block', 'inline-flex', 'inline-grid']);

/**
 * Collect class tokens from a component's markup: static class="..." strings and
 * string literals inside class={[...]} arrays or class={cn(...)} calls.
 */
function classTokens(source: string): string[] {
	// Only the markup: words in the comments and the CSS aren't class names.
	const markup = source
		.slice(source.lastIndexOf('</script>'), source.lastIndexOf('<style>'))
		.replace(/<!--[\s\S]*?-->/g, '');
	const tokens: string[] = [];
	for (const m of markup.matchAll(/class="([^"]*)"/g)) tokens.push(...m[1].split(/\s+/));
	for (const m of markup.matchAll(/'([^']+)'/g)) tokens.push(...m[1].split(/\s+/));
	return tokens.filter(Boolean);
}

function isUtility(token: string): boolean {
	// Skip Svelte class directives and expressions.
	if (token.includes('{') || token.includes('}')) return false;
	// Our own names: a plain word, or a block--element / block__element name.
	if (/^(?:[a-z]+(?:--[a-z0-9-+]+|__[a-z0-9-]+)*)$/.test(token)) {
		// A known utility stem used on its own (block, hidden, group...) is still a utility.
		return KNOWN_UTILITY_STEMS.has(token);
	}
	// Anything with a variant prefix (dark:, hover:, md:...) is Tailwind.
	if (/^[a-z0-9-]+:/.test(token)) return true;
	return UTILITY_PREFIX.test(token) && /-(?:[a-z0-9.[\]/-]+)$/.test(token);
}

describe('self-styled components carry their own CSS', () => {
	for (const name of SELF_STYLED) {
		it(`${name} uses no Tailwind utility class in its markup`, () => {
			const here = dirname(fileURLToPath(import.meta.url));
			const source = readFileSync(join(here, `${name}.svelte`), 'utf8');
			const offenders = classTokens(source).filter(isUtility);
			expect(offenders, `${name} relies on Tailwind for: ${offenders.join(', ')}. Move the look into its <style> block with a plain class name.`).toEqual([]);
		});
	}
});
