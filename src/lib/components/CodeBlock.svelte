<!-- CodeBlock shows selectable source. Start with <CodeBlock {code} /> and put tokenize.ts beside it. -->
<script lang="ts" module>
	export type CodeBlockVariant = 'plain' | 'lined' | 'titled' | 'diff' | 'terminal';
	export type CodeBlockSize = 'sm' | 'md' | 'lg';

	// Clamp each requested range before expanding it, even if the end is enormous.
	export function parseLineRange(spec?: string | null, total = 10000): Set<number> {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- immutable after this function returns
		const result = new Set<number>();
		for (const part of spec?.split(',') ?? []) {
			const match = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
			if (!match) continue;
			const a = Number(match[1]), b = Number(match[2] ?? a);
			if (!a || !b) continue;
			const last = Math.min(total, Math.max(a, b));
			for (let n = Math.min(a, b); n <= last; n++) result.add(n);
		}
		return result;
	}

	function splitLines(code: string) {
		return code.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
	}

	export function countLines(code: string) {
		return splitLines(code).length;
	}

	export function formatLineNumber(n: number, total: number): string {
		const width = String(Math.max(1, total)).length;
		return String(n).padStart(width, ' ');
	}

	export function supportsClipboardAPI() {
		return typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function';
	}

	export async function copyToClipboard(text: string): Promise<boolean> {
		if (!supportsClipboardAPI()) return false;
		try {
			await navigator.clipboard.writeText(text);
			return true;
		} catch {
			return false;
		}
	}

</script>

<script lang="ts">
	import { tokenize, mergeAdjacentPlain, detectLanguage, type Language } from './tokenize';

	interface Props {
		code: string;
		language?: Language | string;
		variant?: CodeBlockVariant;
		size?: CodeBlockSize;
		title?: string;
		fileName?: string;
		lineNumbers?: boolean;
		highlight?: string;
		wrap?: boolean;
		copyable?: boolean;
		theme?: 'light' | 'dark' | 'auto';
		'aria-label'?: string;
	}

	// eslint-disable-next-line svelte/no-unused-props -- aria-label is renamed below
	let {
		code,
		language,
		variant = 'plain',
		size = 'md',
		title,
		fileName,
		lineNumbers,
		highlight,
		wrap = false,
		copyable = true,
		theme = 'dark',
		'aria-label': ariaLabel = 'Code'
	}: Props = $props();

	let lang = $derived<Language>(detectLanguage(code, language));
	let showLineNumbers = $derived(
		lineNumbers ?? (variant === 'lined' || variant === 'diff')
	);
	const lines = $derived(splitLines(code));
	const trailingBreak = $derived(/[\r\n]$/.test(code));
	const highlighted = $derived(parseLineRange(highlight, lines.length));
	const header = $derived(variant === 'terminal' || variant === 'titled' || !!title || !!fileName);
	const rows = $derived(lines.map(line => {
		// Only the first column of a diff is decoration. Keep any indentation after it.
		const mark = variant === 'diff' && /^[+ -]/.test(line) ? line[0] : '';
		const tokens = tokenize(line.slice(mark.length), lang);
		// Paint punctuation with its neighbours so every bracket doesn't need a DOM node.
		for (const token of tokens) if (token.kind === 'punct') token.kind = 'plain';
		return { mark, tokens: mergeAdjacentPlain(tokens) };
	}));
	const source = $derived(variant === 'diff' ? code.replace(/(^|[\r\n])[+ -]/g, '$1') : code);

	let body: HTMLPreElement;
	let canScroll = $state(false);
	let canCopy = $state(false);
	let feedback = $state('');
	let timer: ReturnType<typeof setTimeout>;

	$effect(() => {
		canCopy = supportsClipboardAPI();
		// Watch the content too. Changing the code or the font can change its width.
		const observer = new ResizeObserver(() => {
			canScroll = body.scrollWidth > body.clientWidth;
		});
		observer.observe(body);
		observer.observe(body.querySelector('code')!);
		return () => {
			observer.disconnect();
			clearTimeout(timer);
		};
	});

	async function copy() {
		feedback = await copyToClipboard(source) ? 'Copied' : 'Copy failed';
		clearTimeout(timer);
		timer = setTimeout(() => feedback = '', 1800);
	}
</script>

<div
	class={['codeblock', `variant-${variant}`, `size-${size}`, `theme-${theme}`, { wrap }]}
	role="group"
	aria-label={ariaLabel}
>
	{#snippet copyButton()}
		{#if copyable && canCopy}
			<button type="button" class={['copy-btn', { floating: !header }]}
				onclick={copy} aria-live="polite" aria-label={feedback || 'Copy code'}>
				{feedback || (header ? 'Copy' : '⧉')}
			</button>
		{/if}
	{/snippet}
	{#if header}
		<div class="header">
			{#if variant === 'terminal' && !fileName && !title}
				<span class="terminal-dots" aria-hidden="true">
					<span class="dot"></span>
					<span class="dot"></span>
					<span class="dot"></span>
				</span>
			{/if}
			{#if fileName}
				<span class="file-name">{fileName}</span>
			{/if}
			{#if title}
				<span class="title">{title}</span>
			{/if}
			<span class="lang-tag" aria-hidden="true">{lang}</span>
			{@render copyButton()}
		</div>
	{:else}
		{@render copyButton()}
	{/if}

	<!-- Adjacent tags keep indentation from the template out of the copied source. -->
	<!-- prettier-ignore -->
	{#snippet rowContent(row: (typeof rows)[number], number: number)}
		{#if showLineNumbers}<span
			class="gutter" aria-hidden="true" data-mark={formatLineNumber(number, rows.length)}
		></span>{/if}{#if variant === 'diff'}<span
			class="diff-mark" aria-hidden="true" data-mark={row.mark || ' '}
		></span>{:else if variant === 'terminal'}<span
			class="prompt" aria-hidden="true" data-mark="$ "
		></span>{/if}{#each row.tokens as token, i (i)}<span
			class={'t-' + token.kind}
		>{token.value}</span>{/each}
	{/snippet}

	<!-- Only overflowing blocks need a Tab stop. -->
	<!-- prettier-ignore -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<pre class="body" bind:this={body} tabindex={canScroll ? 0 : undefined} data-lang={lang}><code>{#each rows as row, i (i)}<span
		class={['line', { highlighted: highlighted.has(i + 1), 'diff-add': row.mark === '+', 'diff-del': row.mark === '-' }]}
		data-line={i + 1}>{@render rowContent(row, i + 1)}</span>{i < rows.length - 1 || trailingBreak ? '\n' : ''}{/each}{#if trailingBreak}<span class="end"></span>{/if}</code></pre>
</div>

<style>
	.codeblock {
		position: relative;
		min-width: 0;
		max-width: 100%;
		box-sizing: border-box;
		border-radius: 8px;
		overflow: hidden;
		font-family:
			ui-monospace, SFMono-Regular, Menlo, Monaco, 'Cascadia Code', 'Source Code Pro',
			Consolas, monospace;
		font-feature-settings: 'tnum' 1;
		line-height: 1.55;
		color: var(--cb-fg);
		background: var(--cb-bg);
		color-scheme: light dark;
		--cb-fg: light-dark(#2d2d2d, #d4d4d4);
		--cb-bg: light-dark(#f8f8f8, #1e1e1e);
		--cb-bg-header: light-dark(#efefef, #2d2d2d);
		--cb-fg-muted: light-dark(#525252, #ababab);
		--cb-border: light-dark(#e0e0e0, #3c3c3c);
		--cb-highlight: light-dark(rgba(255, 215, 0, 0.18), rgba(255, 255, 255, 0.06));
		--cb-diff-add: light-dark(rgba(46, 160, 67, 0.14), rgba(46, 160, 67, 0.18));
		--cb-diff-del: light-dark(rgba(248, 81, 73, 0.14), rgba(248, 81, 73, 0.18));
		--cb-keyword: light-dark(#af00db, #c586c0);
		--cb-string: light-dark(#a31515, #ce9178);
		--cb-comment: light-dark(#008000, #6a9955);
		--cb-number: light-dark(#056947, #b5cea8);
		--cb-type: light-dark(#1d657d, #4ec9b0);
		--cb-regex: #d16969;
		--cb-tag: light-dark(#800000, #569cd6);
		--cb-attr: light-dark(#c5252e, #9cdcfe);
	}

	/* An explicit prop wins. Terminal keeps its green-on-black palette. */
	.codeblock.theme-light { color-scheme: light; }
	.codeblock.theme-dark { color-scheme: dark; }
	:global([data-theme='light']) .codeblock.theme-auto { color-scheme: light; }
	:global([data-theme='dark']) .codeblock.theme-auto { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .codeblock.theme-auto { color-scheme: light; }

	.codeblock.variant-terminal {
		color-scheme: dark;
		--cb-fg: #b6f5b6;
		--cb-bg: #0a0f0a;
		--cb-bg-header: #131a13;
		--cb-fg-muted: #6c8a6c;
		--cb-border: #1d2a1d;
		--cb-highlight: rgba(180, 255, 180, 0.06);
		--cb-keyword: #f5c97a;
		--cb-string: #c5d97a;
		--cb-comment: #6c8a6c;
		--cb-number: #d4f59a;
		--cb-type: #f5a87a;
		--cb-tag: #b6f5b6;
		--cb-attr: #b6f5b6;
	}

	.codeblock.size-sm { font-size: 12px; }
	.codeblock.size-md { font-size: 14px; }
	.codeblock.size-lg { font-size: 16px; }

	.header {
		display: flex;
		align-items: center;
		gap: 0.75em;
		padding: 0.55em 0.9em;
		background: var(--cb-bg-header);
		border-bottom: 1px solid var(--cb-border);
		font-size: 0.85em;
		color: var(--cb-fg-muted);
	}

	.file-name,
	.title {
		flex: 0 1 auto;
		color: var(--cb-fg);
		font-weight: 500;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.file-name { font-family: inherit; }
	.title {
		font-family:
			ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
	}

	.lang-tag {
		margin-left: auto;
		padding: 0.1em 0.5em;
		border-radius: 999px;
		background: var(--cb-bg);
		color: var(--cb-fg-muted);
		font-size: 0.75em;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.copy-btn {
		appearance: none;
		border: 1px solid var(--cb-border);
		background: var(--cb-bg);
		color: var(--cb-fg-muted);
		padding: 0.3em 0.7em;
		border-radius: 6px;
		font: inherit;
		font-size: 0.8em;
		cursor: pointer;
		transition: color 120ms ease, border-color 120ms ease;
	}
	.copy-btn:hover {
		color: var(--cb-fg);
		border-color: var(--cb-fg-muted);
	}
	.body:focus-visible { outline: 2px solid var(--cb-attr); outline-offset: -3px; }
	.copy-btn:focus-visible {
		outline: 2px solid var(--cb-attr);
		outline-offset: 2px;
	}
	.copy-btn.floating {
		position: absolute;
		top: 0.6em;
		right: 0.6em;
		padding: 0.25em 0.55em;
		opacity: 0;
		transition: opacity 150ms ease;
	}
	@media (hover: none) {
		.copy-btn.floating {
			position: static;
			display: block;
			margin: 0.4rem 0.4rem 0 auto;
			min-height: 36px;
			min-width: 44px;
			opacity: 1;
		}
	}
	.codeblock:hover .copy-btn.floating,
	.copy-btn.floating:focus-visible { opacity: 1; }

	.terminal-dots {
		display: inline-flex;
		gap: 0.35em;
	}
	.terminal-dots .dot {
		width: 0.7em;
		height: 0.7em;
		border-radius: 50%;
		background: #555;
	}
	.terminal-dots .dot:nth-child(1) { background: #ff5f57; }
	.terminal-dots .dot:nth-child(2) { background: #ffbd2e; }
	.terminal-dots .dot:nth-child(3) { background: #27c93f; }

	.body {
		margin: 0;
		padding: 0.9em 1em;
		overflow-x: auto;
		white-space: pre;
		tab-size: 2;
	}
	.codeblock.size-sm .body { padding: 0.6em 0.8em; }
	.codeblock.size-lg .body { padding: 1.1em 1.2em; }
	.codeblock.wrap .body {
		white-space: break-spaces;
		overflow-wrap: anywhere;
	}

	.body code {
		width: max-content;
		min-width: 100%;
		min-height: 1lh;
		display: block;
		font: inherit;
		color: inherit;
		background: transparent;
	}

	.wrap .body code { width: auto; box-sizing: border-box; }
	/* Keep wrapped continuations under the text, clear of the line numbers. */
	.wrap .line:has(.gutter) { padding-left: 2.5em; }
	.wrap .gutter { margin-left: -2.5em; }
	/* Generated labels leave the selectable text exactly as it appears in the source. */
	[data-mark]::before { content: attr(data-mark); }
	/* Give the selection a place to end after a final newline in Chromium. */
	.end { display: inline-block; width: 1px; height: 1px; }
	/* Keep the newline between rows. WebKit adds its own breaks for block elements. */
	.line { display: inline-block; vertical-align: top; width: 100%; box-sizing: border-box; min-height: 1lh; }
	.line.highlighted { background: var(--cb-highlight); }
	.line.diff-add { background: var(--cb-diff-add); }
	.line.diff-del { background: var(--cb-diff-del); }

	.gutter {
		display: inline-block;
		box-sizing: content-box;
		min-width: 1.5em;
		padding-right: 1em;
		color: var(--cb-fg-muted);
		text-align: right;
		user-select: none;
	}
	.diff-mark {
		display: inline-block;
		width: 1.2em;
		color: var(--cb-fg-muted);
		text-align: center;
		user-select: none;
	}
	.line.diff-add .diff-mark { color: light-dark(#15662e, #6ada86); }
	.line.diff-del .diff-mark { color: light-dark(#a01e19, #ff928c); }
	.prompt {
		color: var(--cb-keyword);
		user-select: none;
	}

	.t-keyword { color: var(--cb-keyword); }
	.t-string { color: var(--cb-string); }
	.t-comment {
		color: var(--cb-comment);
		font-style: italic;
	}
	.t-number { color: var(--cb-number); }
	.t-type { color: var(--cb-type); }
	.t-regex { color: var(--cb-regex); }
	.t-tag { color: var(--cb-tag); }
	.t-attr { color: var(--cb-attr); }
	.t-plain { color: inherit; }

	@media (prefers-reduced-motion: reduce) {
		.copy-btn,
		.copy-btn.floating {
			transition: none;
		}
	}
</style>
