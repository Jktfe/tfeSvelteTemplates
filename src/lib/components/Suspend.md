# Suspend — Technical Logic Explainer

## What Does It Do? (Plain English)

`Suspend` is a drop-in **async boundary** for Svelte 5 — the same job `React.Suspense` does, but as a component you can drop into any route. You hand it a single `source` (a promise, a `() => Promise` getter, or a plain already-loaded value) and it renders three states for you: a **skeleton** while the data is in flight, your **data branch** when it resolves, and an **error + retry** branch when it rejects. It also keeps accessibility and focus correct on your behalf (`aria-busy` while pending, a `role="group"` busy skeleton, a labelled `role="alert"` on failure, and an optional focus-restore on resolve).

Think of it as a **loading/error manager that owns itself** instead of the three little `$state` booleans (`loading`, `data`, `error`) every route hand-rolls.

## How It Works (Pseudo-Code)

```
state:
  live   = toPromise(source)       // swappable promise ref
  lastFocus = document.activeElement (snapshot on mount)

helpers (pure):
  toPromise(v):
    if v is a function (not a promise): return v()   // getter → fresh attempt
    else:                                return Promise.resolve(v)   // value/plain promise

  retry():
    lastFocus = document.activeElement
    live = toPromise(source)                 // swap the ref → {#await} re-runs

render (the boundary itself):
  {#await live }
    <!-- PENDING -->
    <div aria-busy="true">
      skeleton slot, else default shimmer (role="group", prefers-reduced-motion aware)
    {/:then data }
    <!-- RESOLVED -->
      children slot with { data }, else a best-effort text echo
    {/:catch caught }
    <!-- REJECTED -->
      error slot with { error: caught, retry }, else default alert+Retry button
  {/:await}

css:
  the default shimmer animates, but @media (prefers-reduced-motion: reduce)
  freezes it (animation: none) — no layout jump, just no motion.
```

## State Flow Diagram

```
            ┌───────────────────────────────┐
            │  mount: live = toPromise(src)  │
            └──────────────┬────────────────┘
                           │
                  ┌────────▼────────┐
             PENDING             (skeleton, aria-busy=true)
                  │               │
     resolves ▼   │   rejects ▼   │
   ┌──────────────┴──┐   ┌────────▼────────┐
   │ RESOLVED         │   │ REJECTED         │
   │ children{data}   │   │ error{msg,retry} │── retry() ──┐
   │ or echo(data)    │   │ (default: alert) │              │
   └──────────────────┘   └─────────────────┘              │
                                                          │
        live := toPromise(source)  ◄──────────────────────┘  (swap ref → re-await)
```

The whole thing is one swappable `live` promise reference. Svelte 5's `{#await}` re-runs its three branches automatically whenever that reference changes, so `retry()` and a `retryKey` bump just re-create `live` and the boundary re-awaits — no manual state choreography.

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `source` | `unknown \| Promise<unknown> \| () => Promise<unknown>` | — (required) | What to await. A getter re-invokes on retry (fresh attempt); a value/plain promise resolves as-is. |
| `skeleton` | `Snippet` | shimmer bar | Pending UI (default honours reduced motion). |
| `error` | `Snippet<[{ error: unknown; retry: () => void }]>` | alert + Retry | Rejection UI; default is a labelled `role="alert"` with a keyboard-focusable Retry. |
| `children` | `Snippet<[{ data: unknown }]>` | text echo | Resolved UI. |
| `retryKey` | `number` | `0` | Bump to force a re-await of the source. |
| `restoreFocus` | `boolean` | `false` | On resolve, focus the resolved region's first focusable (or restore the last focus). |
| `className` | `string` | `''` | Extra classes on the boundary element. |
| `ariaBusyLabel` | `string` | `'Loading'` | Announced to assistive tech while pending. |

## Edge Cases

- **`source` is a plain value** — `toPromise` wraps it in `Promise.resolve`, so it goes straight to the `then` branch on the next tick (no `undefined` crash).
- **`source` is a getter that fails then succeeds** — `retry()` re-invokes the getter through `toPromise`, so the second attempt sees the flipped state and resolves; covered by test 4.
- **No `children` slot** — the `then` branch falls back to a `{String(data ?? '')}` echo so a nullish resolve still renders a defined string.
- **No `skeleton` slot** — the default shimmer is used; it carries `role="group"` inside an `aria-busy="true"` pending wrapper. A `group` is not a live region, so no `aria-live"` — the busy wrapper does the announcing.
- **`prefers-reduced-motion: reduce`** — the default shimmer's `animation` is switched to `none`; the skeleton stays visible, it just stops moving (no layout shift that could jar reduce-motion users).
- **SSR** — `document`/`activeElement` are read inside `onMount` (client-only), so the snapshot never runs server-side.

## Dependencies

Zero. Uses only Svelte's `onMount` lifecycle hook and the Svelte 5 `{#await}` control flow. No icon library, no state manager, no motion library. Reduced-motion handling is pure CSS `@media (prefers-reduced-motion: reduce)`.

## File Structure

```
src/lib/components/
  Suspend.svelte      # the component (this boundary)
  Suspend.test.ts     # 5 tests: pending skeleton / then-echo / catch+Retry / retry-recovers / 2nd rejection
src/routes/suspend/
  +page.svelte        # demo (ComponentPageShell + catalog shell props) — added at gate integration
```

## Page theme

Only the built-in loading shimmer and error panel change. Your loading, error and resolved snippets keep their own styles. Set `data-theme="light"` or `data-theme="dark"` on the page or a surrounding section. Without a choice, the system setting applies. See [Theming](../../../docs/THEMING.md).
