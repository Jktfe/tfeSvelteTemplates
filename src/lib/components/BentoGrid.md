# BentoGrid — Technical Logic Explainer

## What Does It Do? (Plain English)

BentoGrid arranges a set of tiles into the kind of asymmetric, mixed-size grid you see on landing pages and dashboards — one big tile next to a column of small ones, a wide banner under three squares, and so on. Each tile declares how many columns and rows it wants to span; CSS Grid does the rest. On a phone the whole thing collapses to a single column so nothing gets squashed.

Think of a Japanese bento box: a few large compartments for the main features, smaller compartments for the sides, all packed neatly into one tray.

## How It Works (Pseudo-Code)

```
state:
  items     = list of tiles, each with optional colSpan / rowSpan / href / image
  cols      = max columns at desktop width
  gap       = spacing between tiles

derive container style:
  --bento-cols = cols
  --bento-gap  = gap (px if number, raw string otherwise)

derive tile style for each item:
  --col-span = item.colSpan ?? 1
  --row-span = item.rowSpan ?? 1

render:
  <div class="bento-grid" style={containerStyle}>
    for each item:
      tag = item.href ? 'a' : 'div'
      <tag href={item.href} style={tileStyle}> ... </tag>

CSS:
  default 1 column on mobile (< 768 px)
  at >= 768 px: grid-template-columns = repeat(cols, minmax(0, 1fr))
                grid-auto-rows         = minmax(150 px, auto)
                each tile: grid-column span var(--col-span)
                           grid-row    span var(--row-span)
```

There's no JS-driven layout — every dimension comes out of CSS Grid. The component is essentially a typed, themed wrapper around `display: grid`.

## The Core Concept: Native CSS Grid Spans

The whole layout reduces to two CSS Grid facts:

```
.bento-grid {
  display: grid;
  grid-template-columns: repeat(var(--bento-cols), minmax(0, 1fr));
  grid-auto-rows: minmax(150px, auto);
}

.bento-item {
  grid-column: span var(--col-span, 1);
  grid-row:    span var(--row-span, 1);
}
```

`minmax(0, 1fr)` is the load-bearing piece. `1fr` alone has a quirk — it won't shrink below the intrinsic content size — so a tile with a long title would force the column wider than its share, breaking the grid. `minmax(0, 1fr)` says "take an equal slice but allow shrinking to zero", which is what people actually mean when they say "a 1fr column".

`grid-auto-rows: minmax(150px, auto)` does the same job vertically: every implicit row is at least 150 px tall, but expands to fit content. So a `rowSpan: 2` tile is at least 300 px + the gap, but can grow if its content needs more room.

### Visual example

```
cols = 3, gap = 16 px

tiles: [
  { id: 1, colSpan: 2, rowSpan: 2 },
  { id: 2 }, { id: 3 },
  { id: 4 }, { id: 5, colSpan: 2 }
]

┌───────────────────────────┬─────────────┐
│                           │      2      │
│                           ├─────────────┤
│            1              │      3      │
│       (2x2 hero)          │             │
│                           │             │
├─────────────┬─────────────┴─────────────┤
│      4      │            5              │
│             │       (2x1 banner)        │
└─────────────┴───────────────────────────┘

On mobile (< 768 px) the same tiles stack as a single column,
in source order, ignoring colSpan/rowSpan entirely.
```

The mobile collapse is not a media query that overrides each tile's span — it's that the **mobile rule never applies the spans in the first place**. The `grid-column: span var(--col-span)` rule is wrapped in `@media (min-width: 768px)`, so on phones every tile naturally occupies one row of one column.

## Image Layering & Hover Transforms

Tiles can carry a background image without a separate slot. The image lives in an absolutely-positioned container behind the content, at full strength. The words sit at the bottom, in white, on a dark fade that's only as tall as they are. They can be read over any picture, even a white one, in light and dark. There's also a hover scale that triggers from the tile (not the image itself):

```css
.bento-item {
  position: relative;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.bento-image-container { position: absolute; inset: 0; z-index: 0; }
.bento-content         { position: relative; z-index: 10; }

.bento-item:hover {
  transform: translateY(-4px);
  box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1);
}
.bento-item:hover .bento-image {
  transform: scale(1.05);
}
```

The lift-and-zoom is two transforms on two elements driven by a single `:hover`. Because both `transform` and `opacity` stay on the GPU, even a grid of fifty tiles never repaints anything when the cursor moves around.

`prefers-reduced-motion: reduce` zeroes out both transforms so the grid is fully static for users who need it.

## State Flow Diagram

```
   ┌─────────────────────┐
   │    items prop       │
   │    cols, gap        │
   └──────────┬──────────┘
              │
              ▼
   ┌─────────────────────┐         ┌──────────────────────┐
   │  CSS variables on   │ ──────▶ │  Browser layout pass │
   │  container & tiles  │         │  (no JS recompute)   │
   └─────────────────────┘         └──────────┬───────────┘
                                              │
                                              ▼
                                   ┌──────────────────────┐
                                   │  Rendered grid       │
                                   │  ── responsive via   │
                                   │     media query only │
                                   └──────────┬───────────┘
                                              │
                                              ▼
                              hover ──▶ transform: translateY + scale
                              focus ──▶ outline: 2px solid #3b82f6
                              click or Enter on a tile with href ──▶ it's a link

   prefers-reduced-motion: reduce ──▶ all transforms disabled
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `items` | `BentoItem[]` | four samples | Tiles to render. Each item carries `id`, `title`, optional `description`, `icon`, `image`, `href`, `colSpan`, `rowSpan`, and per-item `class`. |
| `cols` | `number` | `3` | Maximum columns at desktop width (`>= 768 px`). Phones always use one column. |
| `gap` | `number \| string` | `16` | Space between tiles. Numbers become pixels; strings (e.g. `'1rem'`) pass through verbatim. |
| `class` | `string` | `''` | Extra classes appended to the grid container. |
| `itemClass` | `string` | `''` | Extra classes applied to every tile (compose with per-item `item.class`). |

The `BentoItem` type:

```typescript
interface BentoItem {
  id: string | number;
  title: string;
  description?: string;
  icon?: string;     // a character or two, shown above the title
  image?: string;    // URL for background image
  colSpan?: number;
  rowSpan?: number;
  class?: string;
  href?: string;     // when set, the whole tile is an ordinary link
}
```

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| Tile has `colSpan` larger than `cols` | CSS Grid clamps the span to the available track count for that row. The tile fills the row instead of overflowing. |
| Tile has both `image` and `icon` | Both render. The image fills the tile. The icon sits with the words, on the dark fade at the bottom. |
| `gap` passed as a string like `'1.5rem'` | Forwarded verbatim into `--bento-gap`. Any valid CSS length works. |
| Viewport narrower than 768 px | All tiles collapse to a single column in source order. `colSpan` and `rowSpan` are ignored entirely on mobile. |
| Tile has `href` | It's an ordinary `<a>`, with no script. Enter opens it, Cmd or Ctrl+Enter opens a new tab, and Space scrolls the page. In SvelteKit, the page changes without a full reload. |
| Tile has no `href` | It's a plain `<div>`. Tab skips it, as there's nothing to open. |
| User has `prefers-reduced-motion: reduce` | All transforms (lift on hover, zoom on image) are disabled; the grid is fully static. |

## Dependencies

- **Svelte 5.x** — `$props`, `svelte:element` for the dynamic `<a>` / `<div>` switch, and CSS custom properties for the spans.
- Zero external dependencies — pure CSS Grid for layout, pure CSS for hover/focus, no motion library.

## File Structure

```
src/lib/components/BentoGrid.svelte         # implementation
src/lib/components/BentoGrid.md             # this file
src/lib/components/BentoGrid.test.ts        # vitest unit tests
src/routes/bentogrid/+page.svelte           # demo page
src/lib/components/BentoGrid.svelte          # the component, with BentoGridProps and BentoItem at its top and four sample tiles as the default
```

## Theming

The page or a surrounding section can set `data-theme="light"` or `data-theme="dark"`. Without a choice the component follows the system. See [Theming](../../../docs/THEMING.md). The tiles, borders, headings and descriptions adapt. Your images keep their original colours, and words on them are always white on a dark fade.
