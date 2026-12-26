# DatabaseStatus - Technical Logic Explainer

## What Does It Do? (Plain English)

DatabaseStatus is a small pill-shaped badge that tells visitors where the data on the page came from: a live Neon database, the fallback constants shipped in code, fallback constants because the database errored, or data that is intentionally static. It is the visible half of the library's graceful-fallback pattern — pages keep working without a database, and this badge is honest about it.

**Think of it like:** a traffic light on the dashboard. Green means "live data", amber means "demo data", red means "the database was meant to answer but didn't", and grey means "this page never uses a database".

---

## How It Works (Pseudo-Code)

```
INPUTS:
  usingDatabase   (required boolean)
  source          (optional 'database' | 'fallback' | 'error' | 'static')
  message         (optional string)

DERIVED:
  status = source ?? (usingDatabase ? 'database' : 'fallback')

  statusClass = status == 'database' ? 'connected' : status

  icon, label = LOOKUP status:
    'database' → filled dot   "Database Connected"
    'fallback' → ring         "Demo Fixture Data"
    'error'    → triangle     "Database Error - Demo Fixtures"
    'static'   → two lines    "Static Demo Data"

RENDER:
  <div role="status" aria-live="polite" title={message}>
    <span aria-hidden="true"><svg data-mark={status}>…</svg></span>
    <span>{label}</span>
  </div>
```

---

## The Core Concept: Reading a DataSourceResult

Server utilities in `src/lib/server/` return a `DataSourceResult<T>` built with `fromDatabase`, `fromFallback` or `fromDatabaseError` from `dataSource.ts`. Its fields map straight on to this badge's props:

```
  DataSourceResult<T>                  DatabaseStatus
  ─────────────────────                ───────────────
  source: 'database' | 'fallback'  ──▶ source
          | 'error' | 'static'
  usingDatabase: boolean           ──▶ usingDatabase
  message?: string                 ──▶ message   (shown as a hover tooltip)
```

`source` wins when supplied. `usingDatabase` alone can only express two states (database or fallback), so pass `source` whenever you want the error and static states to show.

### Recipe: wiring it to a server load

```typescript
// src/routes/example/+page.server.ts
import type { PageServerLoad } from './$types';
import { loadCardsWithSource } from '$lib/server/cards';

export const load: PageServerLoad = async () => {
	// Take the status from the loader's DataSourceResult. Checking
	// `!!process.env.DATABASE_URL` instead would claim "connected" for the
	// .env.example placeholder and for queries that failed and fell back.
	const result = await loadCardsWithSource();
	return {
		cards: result.data,
		usingDatabase: result.usingDatabase,
		dataSource: result.source,
		dataSourceMessage: result.message
	};
};
```

```svelte
<!-- src/routes/example/+page.svelte -->
<script lang="ts">
	import DatabaseStatus from '$lib/components/DatabaseStatus.svelte';
	let { data } = $props();
</script>

<DatabaseStatus
	usingDatabase={data.usingDatabase}
	source={data.dataSource}
	message={data.dataSourceMessage}
/>
```

---

## Visual States

| Status | Class | Mark | Label | Edge and mark (light / dark) |
|--------|-------|------|-------|------------------------------|
| `database` | `.connected` | filled dot | Database Connected | `#2f6b45` / `#7fb894` |
| `fallback` | `.fallback` | ring | Demo Fixture Data | `#a87b2d` / `#d9b45b` |
| `error` | `.error` | triangle | Database Error - Demo Fixtures | `#9b2c1f` / `#ef9a8c` (words too) |
| `static` | `.static` | two lines | Static Demo Data | `#8b8679` / `#8a93a6` |

The badge is ink on paper, or paper on ink in the dark theme. Each state has its own shape as well as its own colour. Below 640px the pill shrinks its font, padding and mark.

### Transitions
Only the properties that actually change between states are animated:

```css
transition:
  background-color 0.3s ease,
  border-color 0.3s ease,
  color 0.3s ease;

@media (prefers-reduced-motion: reduce) {
  .database-status { transition: none; }
}
```

Listing the properties (rather than `transition: all`) stops the padding and font-size from animating when the mobile breakpoint kicks in.

---

## State Flow Diagram

```
                       ┌──────────────────────┐
                       │  source prop given?  │
                       └──────────┬───────────┘
                  yes ◀───────────┴───────────▶ no
                   │                             │
                   ▼                             ▼
      ┌────────────────────────┐    ┌────────────────────────┐
      │  status = source       │    │  usingDatabase ?       │
      └──┬──────┬──────┬───────┘    └──────┬──────────┬──────┘
         │      │      │      │       true │          │ false
         ▼      ▼      ▼      ▼            ▼          ▼
   [CONNECTED][FALLBACK][ERROR][STATIC] [CONNECTED] [FALLBACK]

   Prop change → $derived recomputes → live region announces the new label
```

---

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `usingDatabase` | `boolean` | — (required) | Whether this page's data actually came from the database (`DataSourceResult.usingDatabase`); used when `source` is omitted. |
| `source` | `'database' \| 'fallback' \| 'error' \| 'static'` | — | Explicit status from `DataSourceResult.source`; takes precedence over `usingDatabase` and distinguishes a failed query (`error`) from an unconfigured database (`fallback`). |
| `message` | `string` | `''` | Extra detail (`DataSourceResult.message`, e.g. the error) shown as the badge's `title` tooltip. |
| `class` | `string` | `''` | Extra classes on the badge. |

---

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| `source` and `usingDatabase` disagree | `source` wins — the badge shows what the server says happened. |
| Only `usingDatabase` supplied | Only the connected and fallback states are reachable. |
| `message` is empty | No tooltip text is shown. |
| Status changes after hydration | `role="status"` with `aria-live="polite"` announces the new label without stealing focus. |
| Screen reader users | The drawn mark is `aria-hidden`, so only the text label is read. |
| Dark theme | The colours follow `data-theme` on the page, or the system setting when there is none. |
| Narrow viewport (≤ 640px) | Font, padding and mark scale down. |

---

## Dependencies

- Zero external dependencies — pure Svelte 5 (`$props`, `$derived`) and scoped CSS; the marks are inline SVG.
- Pairs with `src/lib/server/dataSource.ts`, but does not import it — any boolean or status string works.

---

## File Structure

```
src/lib/components/DatabaseStatus.svelte     # implementation
src/lib/components/DatabaseStatus.md         # this file (rendered inside ComponentPageShell)
src/lib/server/dataSource.ts                 # DataSourceResult helpers that feed the props
src/routes/editor/+page.svelte               # one of several demo pages that mount the badge
```
