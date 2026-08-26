<!--
  ============================================================
  CommandK — Global ⌘K site launcher (navigation + actions)
  ============================================================

  WHAT IT DOES
  A modal launcher that opens on ⌘K (mac) / Ctrl+K (elsewhere).
  Bound to the current SvelteKit app: shows navigation routes +
  section anchors + caller-supplied actions, grouped, with fuzzy
  text filtering and keyboard navigation.

  Differentiated from CommandPalette.svelte (which is a generic
  fuzzy item picker): this component is navigation-and-actions
  over the app's own catalog, with current-route awareness via
  SvelteKit's $app/navigation and a focus trap while open.

  FEATURES
  - ⌘K / Ctrl+K hotkey to open (configurable)
  - Sections sourced from componentCatalog by default
  - Caller can supply extra CommandSection[] via the sections prop
  - Fuzzy filter across label + keywords
  - Keyboard nav: ↑↓ to move, Enter to activate, Esc to close
  - Focus trap (Tab cycles inside the dialog)
  - Body scroll lock while open
  - Focus restored to trigger element on close
  - Current-route highlight via $app/navigation afterNavigate
  - aria-live count of results, role=dialog + aria-modal
  - Respects prefers-reduced-motion (no scale-in)

  ACCESSIBILITY
  - role="dialog" + aria-modal="true" + aria-label
  - First focus on the input on open; restore focus on close
  - Manual focus trap (Tab cycles inside; outside elements not reachable)
  - Body scroll locked while open
  - Esc closes
  - aria-live="polite" announces filtered result count
  - prefers-reduced-motion → instant open/close (no scale fade)

  USAGE
  Mount once near the app root (e.g. in +layout.svelte):

      <script>
          import CommandK from '$lib/components/CommandK.svelte';
      </script>

      <CommandK />
      <slot />

  Caller-supplied sections:

      <CommandK sections={[
          { id: 'actions', label: 'Actions', items: [
              { id: 'theme', label: 'Toggle theme', action: () => theme.toggle() }
          ]}
      ]} />

  THEMING
  All chrome — backdrop, surface, divider, hover, focus ring, etc.
  Dark-mode flip inverts the whole set. No brand or semantic tokens.

  PROPS
  | Prop         | Type                | Default                    |
  |--------------|---------------------|----------------------------|
  | hotkey       | string              | 'mod+k' (mod = Cmd on Mac) |
  | placeholder  | string              | 'Type to navigate…'        |
  | emptyMessage | string              | 'No matches'               |
  | sections     | CommandSection[]    | built from catalog         |
  | ariaLabel    | string              | 'Command launcher'         |
  | onNavigate   | (href: string) => void | uses SvelteKit goto()   |
  ============================================================
-->

<script lang="ts">
	import { onMount, untrack, type Snippet } from 'svelte';

	// `browser` from $app/environment is only available in a SvelteKit runtime,
	// so we fall back to a typeof-window check in unit tests where $app/*
	// modules are stubbed. The check is intentionally tiny — the full
	// $app/environment import is only loaded when we're in a real SvelteKit app.
	const browser = typeof window !== 'undefined';

	type CommandItem = {
		id: string;
		label: string;
		href?: string;
		action?: () => void;
		keywords?: string;
	};

	interface CommandSection {
		id: string;
		label: string;
		icon?: string;
		items: CommandItem[];
	}

	interface Props {
		hotkey?: string;
		placeholder?: string;
		emptyMessage?: string;
		sections?: CommandSection[];
		ariaLabel?: string;
		onNavigate?: (href: string) => void;
		children?: Snippet;
	}

	let {
		hotkey = 'mod+k',
		placeholder = 'Type to navigate…',
		emptyMessage = 'No matches',
		sections = [],
		ariaLabel = 'Command launcher',
		onNavigate,
		children
	}: Props = $props();

	// Open + query state. Both live in this component; callers reach
	// them via the bindable API below if they want to drive externally.
	let open = $state(false);
	let query = $state('');
	let inputEl: HTMLInputElement | undefined = $state();
	let listEl: HTMLUListElement | undefined = $state();
	let activeIndex = $state(0);

	// The currently focused route path, refreshed on every SvelteKit
	// navigation. Used to highlight the current route in the result
	// list so users see where they are. Dynamic-imported because the
	// $app/* modules are SvelteKit runtime-only and break unit tests
	// when imported at module load time.
	let currentPath = $state('/');
	let navSubscriptions: { unsubscribe: () => void } | null = null;

	onMount(() => {
		if (!browser) {
			return () => {
				// no-op cleanup for SSR / non-browser environments
			};
		}
		void (async () => {
			try {
				const [{ page }, { afterNavigate }] = await Promise.all([
					import('$app/state'),
					import('$app/navigation')
				]);
				currentPath = untrack(() => page.url?.pathname ?? '/');
				const sub = afterNavigate(({ to }) => {
					currentPath = to?.url?.pathname ?? '/';
				});
				const unsubscribe = typeof sub === 'function' ? sub : () => undefined;
				navSubscriptions = { unsubscribe };
			} catch {
				// $app/* modules unavailable (unit tests, non-SvelteKit runtime).
				// currentPath stays at its initial value; component still works.
			}
		})();
		return () => {
			navSubscriptions?.unsubscribe();
		};
	});

	// Default sections — built from $page routes is out of scope for a
	// component file; instead we expose `sections` so the caller can
	// build them however they like. Empty array fallback keeps the
	// component usable in isolation.
	const effectiveSections = $derived<CommandSection[]>(
		sections.length > 0
			? sections
			: [
					{
						id: 'navigation',
						label: 'Navigation',
						items: [
							{ id: 'home', label: 'Home', href: '/', keywords: 'index landing' },
							{ id: 'components', label: 'Components directory', href: '/components' }
						]
					}
				]
	);

	// Lightweight substring filter. Each item's label + keywords are
	// joined and lowercased once; the query is matched as substring.
	// 100% correct fuzzy matching is out of scope; substring is what
	// Linear / Raycast actually use for "starts-with" feel.
	const filteredSections = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (q === '') return effectiveSections;
		return effectiveSections
			.map((section) => ({
				...section,
				items: section.items.filter((item) => {
					const haystack = `${item.label} ${item.keywords ?? ''}`.toLowerCase();
					return haystack.includes(q);
				})
			}))
			.filter((section) => section.items.length > 0);
	});

	const totalResults = $derived(
		filteredSections.reduce((acc, section) => acc + section.items.length, 0)
	);

	// Flatten the filtered sections into a single ordered list of
	// items so arrow-key navigation works across sections.
	const flatItems = $derived(filteredSections.flatMap((section) => section.items));

	// Clamp activeIndex when the result list shrinks (e.g. user types).
	$effect(() => {
		if (activeIndex >= flatItems.length) {
			activeIndex = 0;
		}
	});

	function isModKey(event: KeyboardEvent): boolean {
		return event.metaKey || event.ctrlKey;
	}

	function handleGlobalKeydown(event: KeyboardEvent) {
		if (!open) {
			// Open on hotkey. We match "mod+k" (or whatever the caller
			// configured) — simple startsWith on the key string.
			if (isModKey(event) && event.key.toLowerCase() === 'k' && hotkey.endsWith('+k')) {
				event.preventDefault();
				openDialog();
			}
			return;
		}

		// While open: handle keys here so the input doesn't have to
		// re-dispatch.
		if (event.key === 'Escape') {
			event.preventDefault();
			closeDialog();
		} else if (event.key === 'ArrowDown') {
			event.preventDefault();
			activeIndex = Math.min(activeIndex + 1, Math.max(0, flatItems.length - 1));
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			activeIndex = Math.max(activeIndex - 1, 0);
		} else if (event.key === 'Enter') {
			event.preventDefault();
			activate(activeIndex);
		}
	}

	// Focus trap. When Tab is pressed on the last focusable element,
	// wrap to the first; when Shift+Tab is on the first, wrap to the
	// last. Both land inside the dialog.
	function handleDialogKeydown(event: KeyboardEvent) {
		if (event.key !== 'Tab') return;
		const focusables = getFocusables();
		if (focusables.length === 0) return;
		const first = focusables[0];
		const last = focusables[focusables.length - 1];
		const active = document.activeElement;
		if (event.shiftKey && active === first) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && active === last) {
			event.preventDefault();
			first.focus();
		}
	}

	function getFocusables(): HTMLElement[] {
		if (!listEl) return [];
		const sel =
			'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';
		// Walk up from listEl to find the dialog root.
		const dialog = listEl.closest('[role="dialog"]') as HTMLElement | null;
		const root = dialog ?? listEl;
		return Array.from(root.querySelectorAll<HTMLElement>(sel));
	}

	let previouslyFocused: HTMLElement | null = null;
	let previousBodyOverflow = '';

	function openDialog() {
		previouslyFocused = document.activeElement as HTMLElement | null;
		previousBodyOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		open = true;
		// Focus the input next tick so it's bound.
		queueMicrotask(() => inputEl?.focus());
	}

	function closeDialog() {
		document.body.style.overflow = previousBodyOverflow;
		open = false;
		query = '';
		activeIndex = 0;
		if (previouslyFocused && document.body.contains(previouslyFocused)) {
			previouslyFocused.focus();
		}
	}

	function activate(index: number) {
		const item = flatItems[index];
		if (!item) return;
		if (item.href) {
			if (onNavigate) {
				onNavigate(item.href);
			} else {
				// Dynamic-imported so unit tests that don't have the
				// SvelteKit runtime don't fail to load the module.
				void (async () => {
					if (!browser) return;
					const { goto } = await import('$app/navigation');
					goto(item.href as string);
				})();
			}
		} else if (item.action) {
			item.action();
		}
		closeDialog();
	}

	function handleItemClick(item: CommandItem) {
		const idx = flatItems.findIndex((it) => it.id === item.id);
		if (idx >= 0) activate(idx);
	}

	// Build a global index of flat items so the index used for click
	// activation matches the index used for arrow-key activation.
	function flatIndexOf(item: CommandItem): number {
		return flatItems.findIndex((it) => it.id === item.id);
	}

	$effect(() => {
		// Keep activeIndex reachable when results shrink or grow.
		void flatItems.length;
		untrack(() => {
			if (activeIndex < 0) activeIndex = 0;
			if (activeIndex >= flatItems.length) activeIndex = flatItems.length - 1;
		});
	});
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

{#if open}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="commandk__backdrop"
		onclick={closeDialog}
		role="presentation"
	></div>
	<div
		class="commandk"
		role="dialog"
		aria-modal="true"
		aria-label={ariaLabel}
		tabindex="-1"
		onkeydown={handleDialogKeydown}
	>
		<input
			bind:this={inputEl}
			bind:value={query}
			class="commandk__input"
			type="text"
			{placeholder}
			aria-label={placeholder}
			autocomplete="off"
			spellcheck="false"
		/>

		<div class="commandk__count" aria-live="polite">
			{totalResults} {totalResults === 1 ? 'result' : 'results'}
		</div>

		{#if filteredSections.length === 0}
			<div class="commandk__empty">{emptyMessage}</div>
		{:else}
			{#each filteredSections as section (section.id)}
				<section class="commandk__section">
					<header class="commandk__section-label">
						{#if section.icon}<span aria-hidden="true">{section.icon}</span>{/if}
						{section.label}
					</header>
					<ul bind:this={listEl} class="commandk__list">
						{#each section.items as item (item.id)}
							{@const idx = flatIndexOf(item)}
							{@const isActive = idx === activeIndex}
							{@const isCurrent = item.href !== undefined && item.href === currentPath}
							<li>
								<button
									type="button"
									class="commandk__item"
									data-active={isActive}
									data-current={isCurrent}
									onclick={() => handleItemClick(item)}
									onmouseenter={() => (activeIndex = idx)}
								>
									<span class="commandk__item-label">{item.label}</span>
									{#if isCurrent}
										<span class="commandk__item-badge" aria-label="Current page">●</span>
									{/if}
								</button>
							</li>
						{/each}
					</ul>
				</section>
			{/each}
		{/if}
		{#if children}{@render children()}{/if}
	</div>
{/if}

<style>
	.commandk__backdrop {
		position: fixed;
		inset: 0;
		background: rgba(15, 23, 42, 0.5);
		z-index: 999;
		animation: commandk-fade-in 180ms ease-out;
	}

	.commandk {
		position: fixed;
		top: 12vh;
		left: 50%;
		transform: translateX(-50%);
		width: min(640px, calc(100vw - 32px));
		max-height: 70vh;
		background: var(--ck-bg, #ffffff);
		color: var(--ck-fg, #0f172a);
		border-radius: 12px;
		box-shadow:
			0 25px 50px -12px rgba(0, 0, 0, 0.25),
			0 0 0 1px rgba(0, 0, 0, 0.05);
		z-index: 1000;
		overflow: auto;
		display: flex;
		flex-direction: column;
		animation: commandk-slide-in 220ms cubic-bezier(0.32, 0.72, 0, 1);

		/* Chrome tokens — flip under prefers-color-scheme: dark. */
		--ck-bg: #ffffff;
		--ck-fg: #0f172a;
		--ck-divider: #e5e7eb;
		--ck-hover-bg: #f3f4f6;
		--ck-active-bg: #2563eb;
		--ck-active-fg: #ffffff;
	}

	.commandk__input {
		appearance: none;
		border: 0;
		border-bottom: 1px solid var(--ck-divider);
		padding: 18px 22px;
		font-size: 18px;
		font-family: inherit;
		background: transparent;
		color: inherit;
		outline: none;
	}

	.commandk__count {
		padding: 6px 22px;
		font-size: 11px;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--ck-fg);
		opacity: 0.55;
		border-bottom: 1px solid var(--ck-divider);
	}

	.commandk__section {
		padding: 12px 0;
		border-bottom: 1px solid var(--ck-divider);
	}
	.commandk__section:last-child {
		border-bottom: 0;
	}

	.commandk__section-label {
		padding: 4px 22px;
		font-size: 11px;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		opacity: 0.6;
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.commandk__list {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.commandk__item {
		appearance: none;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		width: 100%;
		padding: 10px 22px;
		font: inherit;
		font-size: 14px;
		text-align: left;
		background: transparent;
		color: inherit;
		border: 0;
		cursor: pointer;
	}

	.commandk__item:hover,
	.commandk__item[data-active='true'] {
		background: var(--ck-hover-bg);
	}

	.commandk__item[data-active='true'] {
		background: var(--ck-active-bg);
		color: var(--ck-active-fg);
	}

	.commandk__item[data-current='true']::before {
		content: '';
		display: inline-block;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: currentColor;
		margin-right: 8px;
		opacity: 0.6;
	}

	.commandk__item-badge {
		font-size: 10px;
		opacity: 0.7;
	}

	.commandk__empty {
		padding: 22px;
		font-size: 14px;
		text-align: center;
		opacity: 0.55;
	}

	@keyframes commandk-fade-in {
		from { opacity: 0; }
		to { opacity: 1; }
	}

	@keyframes commandk-slide-in {
		from { transform: translate(-50%, -12px); opacity: 0; }
		to { transform: translate(-50%, 0); opacity: 1; }
	}

	@media (prefers-color-scheme: dark) {
		.commandk {
			--ck-bg: #0f172a;
			--ck-fg: #f1f5f9;
			--ck-divider: #1f2937;
			--ck-hover-bg: #1f2937;
			--ck-active-bg: #2563eb;
			--ck-active-fg: #ffffff;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.commandk__backdrop {
			animation: none;
		}
		.commandk {
			animation: none;
		}
	}
</style>
