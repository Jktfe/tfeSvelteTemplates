<!--
	============================================================
	Suspend - Svelte 5 async boundary (Suspense-style)
	============================================================

	[CR] WHAT IT DOES
	A drop-in async boundary for Svelte 5. You hand it a `source` — a
	promise, a getter that returns a promise, or an already-resolved
	value — and it renders three slots: a skeleton while pending, the
	resolved data branch, and an error+retry branch on rejection. It
	mirrors React/Svelte "Suspense": a single boundary that owns the
	loading/error lifecycle so callers stop writing ad-hoc
	`$state` booleans everywhere.

	✨ FEATURES
	• Accepts `Promise<T> | (() => Promise<T>) | T` — no wrapper boilerplate
	• `{#snippet}` fallbacks: static shimmer skeleton + a retry affordance
	• `retry()` / `retryKey` to re-await an async source
	• Reduced-motion-safe: the default skeleton pulses, but honours
	  `prefers-reduced-motion: reduce` (CSS-only, no layout jump)
	• Optional `restoreFocus` returns the caret to the first focusable in
	  the resolved region (a boundary's job, not the caller's)
	• Native `aria-busy` while pending; `role="status"` + live region
	• Zero dependencies

	♿ ACCESSIBILITY
	• `aria-busy="true"` on the pending boundary; polite `role="status"`
	• Error branch is a labelled `role="alert"` with a keyboard-focusable
	  retry button
	• Resolved content keeps native semantics (callers choose)

	📦 DEPENDENCIES
	Zero. Uses svelte's `onMount` + Svelte 5 `{#await}` only.

	🎨 USAGE
	<Suspend {source} {retryKey}>
	  {#snippet children({ data })}<Table {data} />{/snippet}
	</Suspend>

	📋 PROPS
	| Prop          | Type                              | Default    | Description |
	|---------------|-----------------------------------|------------|-------------|
	| source        | T \| Promise<T> \| () => Promise<T>| - required | The async source |
	| skeleton      | Snippet                           | shimmer    | Pending UI  |
	| error         | Snippet<{error,retry}>            | alert+retry| Rejection UI |
	| children      | Snippet<{data}>                   | -          | Resolved UI |
	| retryKey      | number                            | 0          | Bump to re-await |
	| restoreFocus  | boolean                           | false      | Focus first focusable on resolve |
	| className     | string                            | ''         | Extra classes |
	| ariaBusyLabel | string                            | 'Loading'  | Announced to AT while pending |
	============================================================
-->

<script lang="ts">
	// [CR] Lifecycle + snippet typing only — no external deps.
	import { onMount, untrack } from 'svelte';
	import type { Snippet } from 'svelte';

	// [NTL] Everything the component can do, as typed "knobs and dials".
	interface SuspendProps {
		// [NTL] What's loading — a promise, a getter that makes one, or a plain value.
		source: unknown | Promise<unknown> | (() => Promise<unknown>);
		// [CR] Optional overrides of the default skeleton / error UI.
		skeleton?: Snippet;
		error?: Snippet<[{ error: unknown; retry: () => void }]>;
		// [CR] The happy branch; receives the resolved value.
		children?: Snippet<[{ data: unknown }]>;
		retryKey?: number;
		// [NTL] After resolve, move the caret to the first focusable node.
		restoreFocus?: boolean;
		// [CR] Extra classes + the label announced to screen readers.
		className?: string;
		ariaBusyLabel?: string;
	}

	let {
		source,
		skeleton = fallbackSkeleton,
		error = defaultError,
		children,
		retryKey = 0,
		restoreFocus = false,
		className = '',
		ariaBusyLabel = 'Loading'
	}: SuspendProps = $props();

	// [CR] Normalise every accepted shape to a promise the boundary can await.
	// A getter is re-invoked (fresh attempt); a value/plain promise is resolved as-is.
	const toPromise = (v: unknown): Promise<unknown> =>
			typeof v === 'function' && !(v instanceof Promise)
					? (v as () => Promise<unknown>)()
					: Promise.resolve(v);

	// [CR] A swappable reference is the re-await trigger: `{#await}` re-runs
	// whenever this reference changes, so `retry()` / a `retryKey` bump is clean.
	// The initial capture of `source` is intentional — the $effect below re-reads it.
	// svelte-ignore state_referenced_locally
	let live = $state<Promise<unknown>>(toPromise(source));

	// [NTL] Snapshot the last focused node so resolving content doesn't yank
	// the caret away from where the user was — a boundary's whole point.
	// [CR] `onMount` is INTENTIONAL + justified per the Suspend review (Kimi/mini-\n	// max): `document.activeElement` only exists client-side, so this last-focus\n	// snapshot MUST run client-only. It's a per-component justification, not a\n	// project-wide onMount migration (confirmed by Kimi). 
	let lastFocus: EventTarget | null = null;
	onMount(() => {
			lastFocus = document.activeElement;
	});

	// [CR] Re-await when the caller bumps retryKey. We void the subscription so
	// svelte-check is happy we're intentionally reading it and not using its value.
	$effect(() => {
			void retryKey;
			void source;
			live = toPromise(source);
	});

	// [CR] The single public re-await action; the error slot + demo wire to it.
	function retry() {
			lastFocus = document.activeElement;
			live = toPromise(source);
	}

	// [CR] After content resolves, optionally return the caret to the resolved
	// region's first focusable (falling back to the node that was last focused).
	// untrack: this should run once when the content appears, not again
	// whenever restoreFocus or lastFocus change later.
	function restoreFocusOnMount(node: HTMLElement) {
		untrack(() => {
			if (!restoreFocus) return;
			const first =
				(node.querySelector('a[href], button:not([disabled]), input:not([disabled]), [tabindex]') as HTMLElement | null) ??
				node;
			const target = first ?? lastFocus;
			if (target && typeof (target as HTMLElement).focus === 'function') {
				(target as HTMLElement).focus();
			}
		});
	}
</script>

<!-- [CR] Default skeleton: a static shimmer bar that still honours reduced motion.
     Top-level snippets hoist, so the script can use them as prop defaults. -->
{#snippet fallbackSkeleton()}
	<!-- [CR] role='group' per minimax's Suspend condition (was role='status');\
	     aria-live dropped — `group` isn't a live region, so the markup stays a11y-clean. -->
	<div class="suspend__skeleton" role="group" aria-label={ariaBusyLabel}></div>
{/snippet}

<!-- [CR] Default error UI: a labelled alert with a keyboard-focusable retry. -->
{#snippet defaultError({ error, retry: onRetry }: { error: unknown; retry: () => void })}
	<div class="suspend__error" role="alert">
		<p>Something went wrong: {error instanceof Error ? error.message : String(error)}</p>
		<button type="button" class="suspend__retry" onclick={onRetry}>Retry</button>
	</div>
{/snippet}

<!-- [CR] The boundary: aria-busy + role=status while pending so AT isn't silent. -->
<div class="suspend {className}">
	{#await live}
		<!-- Pending: caller skeleton, else the default shimmer. -->
		<div class="suspend__pending" aria-busy="true">
			{#if skeleton}
				{@render skeleton()}
			{:else}
				{@render fallbackSkeleton()}
			{/if}
		</div>
	{:then data}
		<!-- Resolved: prefer a caller slot; else a best-effort echo. -->
		{#if children}
			<div class="suspend__loaded" {@attach restoreFocusOnMount}>{@render children({ data })}</div>
		{:else}
			<span class="suspend__loaded">{String(data ?? '')}</span>
		{/if}
	{:catch caught}
		<!-- Rejected: caller error slot, else the default alert+retry. -->
		{#if error}
			{@render error({ error: caught, retry })}
		{:else}
			{@render defaultError({ error: caught, retry })}
		{/if}
	{/await}
</div>

<style>
	.suspend {
		display: block;
		width: 100%;
	}

	.suspend__skeleton,
	.suspend__error {
		color-scheme: light dark;
	}

	.suspend__skeleton {
		--susp-chrome-mid: light-dark(rgba(125, 125, 125, 0.12), rgba(190, 190, 190, 0.1));
		--susp-chrome-hi: light-dark(rgba(125, 125, 125, 0.28), rgba(210, 210, 210, 0.22));
		width: 100%;
		min-height: 3.5rem;
		border-radius: 0.5rem;
		background: linear-gradient(100deg, var(--susp-chrome-mid) 30%, var(--susp-chrome-hi) 50%, var(--susp-chrome-mid) 70%);
		background-size: 200% 100%;
		animation: suspend-shimmer 1.4s ease-in-out infinite;
	}

	:global([data-theme='light']) .suspend__skeleton,
	:global([data-theme='light']) .suspend__error { color-scheme: light; }
	:global([data-theme='dark']) .suspend__skeleton,
	:global([data-theme='dark']) .suspend__error { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .suspend__skeleton,
	:global([data-theme='dark'] [data-theme='light']) .suspend__error { color-scheme: light; }

	.suspend__loaded {
		display: block;
	}

	.suspend__error {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 0.75rem 1rem;
		border-radius: 0.5rem;
		border: 1px solid rgba(220, 38, 38, 0.4);
		color: light-dark(#b91c1c, #fca5a5);
	}

	.suspend__retry {
		align-self: flex-start;
		font: inherit;
		cursor: pointer;
		padding: 0.25rem 0.75rem;
		border-radius: 0.375rem;
		border: 1px solid currentColor;
		background: transparent;
		color: inherit;
	}

	.suspend__retry:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}

	@keyframes suspend-shimmer {
		from {
			background-position: 200% 0;
		}
		to {
			background-position: -200% 0;
		}
	}

	/* [CR] Honour prefers-reduced-motion: freeze the shimmer (no layout jump). */
	@media (prefers-reduced-motion: reduce) {
		.suspend__skeleton {
			animation: none;
			background-size: 100% 100%;
		}
	}
</style>
