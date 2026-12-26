<!-- Bind value for a small HTML editor with a keyboard toolbar. Svelte 5 only. -->
<script lang="ts">
	interface Props {
		value?: string;
		placeholder?: string;
		onChange?: (html: string) => void;
		ariaLabel?: string;
		disabled?: boolean;
	}

	let {
		value = $bindable(''),
		placeholder = 'Start writing…',
		onChange,
		ariaLabel = 'Rich text editor',
		disabled = false
	}: Props = $props();

	let editor: HTMLDivElement;
	let toolbarEl: HTMLDivElement;
	let tabStop = $state(0);
	let isEmpty = $state(true);
	let composing = $state(false);
	let lastValue: string | undefined;
	let saved: Range | null = null;
	let active = $state<Record<string, boolean>>({
		bold: false, italic: false, underline: false, h2: false, ul: false, ol: false
	});

	const allowed = new Set(['B', 'I', 'U', 'STRONG', 'EM', 'A', 'H2', 'UL', 'OL', 'LI', 'P', 'BR']);
	const discard = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'IFRAME', 'OBJECT', 'EMBED', 'NOSCRIPT']);

	function validLink(href: string) {
		if (!href.trim()) return false;
		try {
			// Resolve relative links against a fixed base and check the parsed protocol.
			return ['https:', 'http:', 'mailto:', 'tel:'].includes(new URL(href, 'https://example.org/').protocol);
		} catch {
			return false;
		}
	}

	// Rebuild allowed elements. Ordinary wrappers lose their attributes but keep their text.
	function copyChildren(source: Node, target: Node) {
		for (const child of source.childNodes) {
			if (child.nodeType === Node.TEXT_NODE) {
				target.appendChild(child.cloneNode());
				continue;
			}
			if (child.nodeType !== Node.ELEMENT_NODE) continue;
			const el = child as HTMLElement;
			if (el.namespaceURI !== 'http://www.w3.org/1999/xhtml' || discard.has(el.tagName)) continue;
			// Documents often wrap the whole page in a normal-weight b. Keep only
			// explicit emphasis from styled spans, never the style attribute itself.
			const weight = el.style.fontWeight;
			if (el.tagName === 'B' && (weight === 'normal' || weight === '400')) {
				copyChildren(el, target);
				continue;
			}
			if (el.tagName === 'SPAN') {
				let inside = target;
				if (weight === 'bold' || Number(weight) >= 600) inside = inside.appendChild(document.createElement('strong'));
				if (el.style.fontStyle === 'italic') inside = inside.appendChild(document.createElement('em'));
				copyChildren(el, inside);
				continue;
			}
			const tag = el.tagName === 'DIV' && !el.querySelector('div,p,h2,ol,ul') ? 'P' : el.tagName;
			const href = el.getAttribute('href')?.trim() ?? '';
			if (!allowed.has(tag) || (tag === 'A' && !validLink(href))) {
				copyChildren(el, target);
				continue;
			}
			const clean = document.createElement(tag.toLowerCase());
			if (tag === 'A') {
				clean.setAttribute('href', href);
				clean.setAttribute('rel', 'noopener noreferrer');
				clean.setAttribute('target', '_blank');
			}
			copyChildren(el, clean);
			target.appendChild(clean);
		}
	}

	function sanitise(html: string) {
		const source = document.createElement('template');
		source.innerHTML = html;
		const result = document.createElement('div');
		copyChildren(source.content, result);
		return result.innerHTML;
	}

	function selection() {
		const sel = window.getSelection();
		const range = sel?.rangeCount ? sel.getRangeAt(0) : null;
		return range && editor?.contains(range.commonAncestorContainer) ? range : null;
	}

	function refreshActive() {
		const range = selection();
		if (!range || disabled) return;
		saved = range.cloneRange();
		const start = range.startContainer;
		const parent = start instanceof Element ? start : start.parentElement;
		const list = parent?.closest('ul, ol');
		active = {
			bold: document.queryCommandState?.('bold') ?? false,
			italic: document.queryCommandState?.('italic') ?? false,
			underline: document.queryCommandState?.('underline') ?? false,
			h2: editor.contains(parent?.closest('h2') ?? null),
			ul: editor.contains(list ?? null) && list?.tagName === 'UL',
			ol: editor.contains(list ?? null) && list?.tagName === 'OL'
		};
	}

	// Record our own edits without replacing the live DOM or losing the undo history.
	function commit() {
		if (composing || disabled) return;
		isEmpty = !editor.textContent?.trim();
		const clean = sanitise(editor.innerHTML);
		if (clean !== value) {
			lastValue = value = clean;
			onChange?.(clean);
		}
		refreshActive();
	}

	// Wait until focus leaves the editor and toolbar before replacing a draft.
	// If the reader types again first, that newer edit wins.
	let editing = $state(false);
	function leave(event: FocusEvent) {
		const root = event.currentTarget as HTMLElement;
		if (!root.contains(event.relatedTarget as Node | null)) editing = false;
	}
	$effect(() => {
		if (editing || composing || value === lastValue) return;
		const clean = sanitise(value);
		lastValue = value = clean;
		if (editor.innerHTML === clean) return;
		saved = null;
		// eslint-disable-next-line svelte/no-dom-manipulating
		editor.innerHTML = clean;
		isEmpty = !editor.textContent?.trim();
	});

	// execCommand is deprecated, but unlike replacing innerHTML it preserves native undo.
	function exec(command: string, arg?: string) {
		if (disabled || composing) return;
		const current = selection();
		const range = current ?? saved;
		editor.focus({ preventScroll: true });
		if (range && editor.contains(range.commonAncestorContainer) && (!current || !selection())) {
			const sel = window.getSelection();
			sel?.removeAllRanges();
			sel?.addRange(range);
		}
		document.execCommand(command, false, arg);
		commit();
	}

	function paste(event: ClipboardEvent) {
		event.preventDefault();
		const html = event.clipboardData?.getData('text/html');
		const clean = html && sanitise(html);
		const text = event.clipboardData?.getData('text/plain');
		if (clean) exec('insertHTML', clean);
		else if (text) exec('insertText', text);
	}

	function addLink() {
		const url = window.prompt('Link URL')?.trim();
		if (url === '') exec('unlink');
		else if (url && validLink(url)) exec('createLink', url);
	}

	function handleToolbarKeydown(event: KeyboardEvent): void {
		if (!toolbarEl) return;
		const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
		if (!keys.includes(event.key)) return;
		const buttons = Array.from(
			toolbarEl.querySelectorAll<HTMLButtonElement>('button:not([disabled])')
		);
		const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
		if (current === -1) return;
		event.preventDefault();
		let next = current;
		if (event.key === 'ArrowRight') next = (current + 1) % buttons.length;
		else if (event.key === 'ArrowLeft') next = (current - 1 + buttons.length) % buttons.length;
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = buttons.length - 1;
		buttons[next]?.focus();
	}

	const tools = [
		{ id: 'bold', label: 'Bold', cmd: () => exec('bold') },
		{ id: 'italic', label: 'Italic', cmd: () => exec('italic') },
		{ id: 'underline', label: 'Underline', cmd: () => exec('underline') },
		{ id: 'h2', label: 'Heading', cmd: () => exec('formatBlock', active.h2 ? 'p' : 'h2') },
		{ id: 'ul', label: 'Bullet list', cmd: () => exec('insertUnorderedList') },
		{ id: 'ol', label: 'Numbered list', cmd: () => exec('insertOrderedList') },
		{ id: 'link', label: 'Insert link', cmd: addLink },
		{ id: 'clear', label: 'Clear formatting', cmd: () => exec('removeFormat') }
	];
</script>

<svelte:document onselectionchange={refreshActive} />

<div class={['rte', { 'rte-disabled': disabled }]} onfocusin={() => editing = true} onfocusout={leave}>
	<div
		class="rte-toolbar"
		role="toolbar"
		aria-label="Text formatting"
		tabindex="-1"
		bind:this={toolbarEl}
		onkeydown={handleToolbarKeydown}
	>
		{#each tools as tool, i (tool.id)}
			<button
				type="button"
				class={['rte-btn', { 'is-active': active[tool.id] }]}
				aria-label={tool.label}
				aria-pressed={tool.id in active ? (active[tool.id] ? 'true' : 'false') : undefined}
				tabindex={i === tabStop ? 0 : -1}
				onfocus={() => tabStop = i}
				{disabled}
				onpointerdown={(e) => e.preventDefault()}
				onclick={tool.cmd}
			>
				{#if tool.id === 'bold'}
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h6a4 4 0 0 1 0 8H7zM7 12h7a4 4 0 0 1 0 8H7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" /></svg>
				{:else if tool.id === 'italic'}
					<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="14" y1="4" x2="19" y2="4" /><line x1="5" y1="20" x2="10" y2="20" /><line x1="15" y1="4" x2="9" y2="20" /></svg>
				{:else if tool.id === 'underline'}
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v6a6 6 0 0 0 12 0V4" /><line x1="4" y1="21" x2="20" y2="21" /></svg>
				{:else if tool.id === 'h2'}
					<svg viewBox="0 0 24 24" aria-hidden="true"><text x="2" y="18" font-size="16" font-weight="700" fill="currentColor" stroke="none">H2</text></svg>
				{:else if tool.id === 'ul'}
					<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="4" cy="6" r="1.6" fill="currentColor" stroke="none" /><circle cx="4" cy="12" r="1.6" fill="currentColor" stroke="none" /><circle cx="4" cy="18" r="1.6" fill="currentColor" stroke="none" /><line x1="9" y1="6" x2="20" y2="6" /><line x1="9" y1="12" x2="20" y2="12" /><line x1="9" y1="18" x2="20" y2="18" /></svg>
				{:else if tool.id === 'ol'}
					<svg viewBox="0 0 24 24" aria-hidden="true"><text x="1" y="8" font-size="7" fill="currentColor" stroke="none">1.</text><text x="1" y="15" font-size="7" fill="currentColor" stroke="none">2.</text><text x="1" y="22" font-size="7" fill="currentColor" stroke="none">3.</text><line x1="9" y1="6" x2="20" y2="6" /><line x1="9" y1="12" x2="20" y2="12" /><line x1="9" y1="18" x2="20" y2="18" /></svg>
				{:else if tool.id === 'link'}
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1.5 1.5" /><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1.5-1.5" /></svg>
				{:else}
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7V4h16v3" /><line x1="9" y1="20" x2="15" y2="20" /><line x1="12" y1="4" x2="12" y2="20" /><line x1="16" y1="10" x2="21" y2="15" /><line x1="21" y1="10" x2="16" y2="15" /></svg>
				{/if}
			</button>
		{/each}
	</div>

	<div class="rte-surface">
		<div
			class="rte-editor"
			bind:this={editor}
			contenteditable={!disabled}
			role="textbox"
			aria-multiline="true"
			aria-label={ariaLabel}
			tabindex={disabled ? -1 : 0}
			oninput={commit}
			onpaste={paste}
			ondrop={event => event.preventDefault()}
			oncompositionstart={() => composing = true}
			oncompositionend={() => {
				composing = false;
				commit();
			}}
			onfocus={refreshActive}
		></div>
		{#if isEmpty}
			<p class="rte-placeholder" aria-hidden="true">{placeholder}</p>
		{/if}
	</div>
</div>

<style>
	.rte {
		color-scheme: light dark;
		--rte-bg: light-dark(#ffffff, #15171c);
		--rte-fg: light-dark(#1a1a1a, #e7e9ee);
		--rte-muted: light-dark(#596579, #a1aab8);
		--rte-border: light-dark(#d9dce1, #2c313a);
		--rte-toolbar-bg: light-dark(#f6f7f9, #1c1f26);
		--rte-btn-hover: light-dark(#e8eaed, #2a2f38);
		--rte-btn-active-bg: light-dark(#2563eb, #3b82f6);
		--rte-btn-active-fg: #ffffff;
		--rte-accent: light-dark(#2563eb, #60a5fa);
		--rte-link: light-dark(#2563eb, #93c5fd);

		border: 1px solid var(--rte-border);
		border-radius: 0.625rem;
		background: var(--rte-bg);
		color: var(--rte-fg);
		overflow: hidden;
		font-family: inherit;
	}

	:global([data-theme='light']) .rte { color-scheme: light; }
	:global([data-theme='dark']) .rte { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .rte { color-scheme: light; }

	.rte-disabled {
		opacity: 0.6;
		pointer-events: none;
	}

	.rte-toolbar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		padding: 0.4rem;
		background: var(--rte-toolbar-bg);
		border-bottom: 1px solid var(--rte-border);
	}

	.rte-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 1px solid transparent;
		border-radius: 0.4rem;
		background: transparent;
		color: var(--rte-fg);
		cursor: pointer;
		transition: background-color 0.12s ease, color 0.12s ease, border-color 0.12s ease;
	}

	/* Only with a mouse. On a phone, a button you'd just turned off would stay grey. */
	@media (hover: hover) {
		.rte-btn:hover {
			background: var(--rte-btn-hover);
		}
	}

	.rte-btn.is-active {
		background: var(--rte-btn-active-bg);
		color: var(--rte-btn-active-fg);
		border-color: var(--rte-btn-active-bg);
	}

	.rte-btn:focus-visible {
		outline: 2px solid var(--rte-accent);
		outline-offset: 2px;
	}

	.rte-btn svg {
		width: 1.1rem;
		height: 1.1rem;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
		fill: none;
	}

	.rte-surface {
		position: relative;
	}

	.rte-editor {
		min-height: min(9rem, 30dvh);
		max-height: 40dvh;
		overflow: auto;
		box-sizing: border-box;
		padding: 0.75rem 0.9rem;
		outline: none;
		line-height: 1.55;
		overflow-wrap: break-word;
	}

	.rte-editor:focus-visible {
		outline: 2px solid var(--rte-accent);
		outline-offset: -2px;
		border-radius: 0.3rem;
	}

	.rte-placeholder {
		position: absolute;
		inset: 0.75rem 0.9rem auto;
		margin: 0;
		color: var(--rte-muted);
		pointer-events: none;
		user-select: none;
	}

	/* Editable content styling — scoped via :global because contenteditable
	   nodes are created at runtime and not seen by Svelte's static analyser. */
	.rte-editor :global(h2) {
		font-size: 1.25rem;
		font-weight: 700;
		margin: 0.4rem 0;
	}

	.rte-editor :global(p) {
		margin: 0 0 0.5rem;
	}

	.rte-editor :global(ul) { list-style: disc; }
	.rte-editor :global(ol) { list-style: decimal; }

	.rte-editor :global(ul),
	.rte-editor :global(ol) {
		margin: 0 0 0.5rem;
		padding-left: 1.5rem;
	}

	.rte-editor :global(a) {
		color: var(--rte-link);
		text-decoration: underline;
	}

	@media (prefers-reduced-motion: reduce) {
		.rte-btn {
			transition: none;
		}
	}
</style>
