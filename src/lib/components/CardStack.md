# CardStack

## What Does It Do? (Plain English)

CardStack lays out a small pile of overlapping photos. Hover over a print or Tab to it to see its title. Click, tap or press Enter or Space to bring it to the front and read its caption. Activate it again or press Escape to put it back. Previous and Next browse the pile without needing a swipe.

Copy `CardStack.svelte` into `src/lib/components/`, then paste the three-photo example from the demo page into `+page.svelte`. Use `#lib` for the import in a new SvelteKit 3 project, or `$lib` in SvelteKit 2. Change the photo URLs and their captions to make it yours.

## How It Works (Pseudo-Code)

```text
show print 0 at the front when nothing is picked
for each print, work out how far it is from the front
  the front print is in slot 0, and later slots overlap it
when a print is picked, give it slot 0 and show its caption
when an arrow key or swipe asks for another print, wrap at either end
```

## Make the Fan Tighter or Wider

Look for `--peek` in the scoped styles. It controls how much of each print sticks out. The component leaves room for one full print and shares the remaining space among the exposed edges. On a smaller screen the full print shrinks, too. How much it shrinks depends on how many prints you add.

## Peek Without Picking Up

On hover or keyboard focus, the preview print lifts, its neighbours part and the covered title disappears. The buttons themselves stay in place, so the moving paper can't make the preview flicker. After a click the preview waits for the pointer to move again, so the next print under the cursor won't cover the one you just selected.

## The Throw

Move on from the front print, with a swipe, Next, an arrow key or a click on the one behind, and it flies out to the side and tucks itself in at the back. It is a CSS animation: `throw` in the styles moves it, and `450ms` sets how long it takes. Previous simply slides, and so does everything for people who ask for less movement.

## State Flow Diagram

```text
Resting ── hover or focus ──► Title preview
   │                               │
   └───────── activate ◄────────────┘
                 │
                 ▼
              Picked ◄── arrow keys or swipe ──► Another print
                 │
                 └── activate again or Escape ──► Resting
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `cards` | `PrintCard[]` | `[]` | Each entry can have an `image` URL, `title` and `content` (a plain-text caption). |
| `cardWidth` | `number` | `300` | Maximum print width in pixels. |
| `cardHeight` | `number` | `400` | Height at the requested width. The print usually shrinks proportionally in narrower containers. |
| `stackDirection` | `'ltr'` or `'rtl'` | `'ltr'` | The side the prints fan towards. Arrows and swipes follow that direction. |

## Edge Cases

- One print can still open and close; an empty stack renders nothing. The fan works best with a handful of prints.
- Vertical swipes scroll the page as normal. A clearly horizontal swipe browses the stack instead.
- The print paper and caption colours follow the OS theme, or a parent with `data-theme="light"` or `data-theme="dark"`.
- Reduced motion keeps the same end states and removes the transitions.
- **Migration:** Remove `partialRevealSide`. It was ignored; use `stackDirection="rtl"` to mirror the fan or omit it to keep the default. `content` now renders as text; any HTML tags in captions appear literally. Use plain text instead of HTML if you don't want the tags to appear.

## Dependencies

Svelte 5. No other components, stylesheets or packages are required. The demo fixtures and new database seed rows point to local WebP files. Existing database rows keep their original URLs. The copy-paste example uses public photo URLs, so you do not need to copy the demo’s image files.

## File Structure

- `CardStack.svelte` — all the component code and styles. Copy this file.
- `CardStack.test.ts` — interaction tests.
- `src/routes/cardstack/+page.svelte` — live examples.
- `static/img/cardstack/` — live demo photos and source credits; not needed in a fresh app.
