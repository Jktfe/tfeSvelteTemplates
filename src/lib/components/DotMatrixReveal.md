# DotMatrixReveal

## What Does It Do? (Plain English)

Two images occupy the same frame. When the visitor's cursor crosses the frame (or the frame scrolls into view), the second image is revealed through a **grid of growing squares** that radiate outward from the cursor — like a dot-matrix printer developing the picture in real time. Move the cursor and the reveal frontier follows it.

## How It Works (Pseudo-Code)

```
load both images; size the canvas to the wrapper (dpr ≤ 2)
on trigger (hover / scroll-into-view / focus):
    animate progress 0 → 1 with a spring-ish approach
each frame:
    clear; for each grid cell within the reveal frontier band:
        grow = smoothstep falloff by distance from epicentre
        draw the hover image's cell-region, scaled by grow, centred in the cell
idle → cancel rAF (zero cost when nothing moves)
reduced motion → skip the canvas entirely; crossfade the top image instead
```

## The Cell-Grid Frontier

The reveal isn't a circular mask — it's a **per-cell grow**. Each cell's square scales from 0 to full-bleed based on its distance from the epicentre, with a four-cell "bleed" band so the frontier reads as a soft wave of dots rather than a hard clip. A guard caps the grid at ~4k cells (auto-coarsening `cellSize` on huge images) so the frame budget survives on mobile.

## State Flow Diagram

```
idle ──trigger──▶ animating (progress 0→1, frontier follows cursor)
  ▲                    │
  └── pointerleave ────┘ (progress → 0)
reduced motion: idle ⇄ revealed (crossfade, no canvas work)
```

## Props Reference

| Prop | Type | Default | Description |
|---|---|---|---|
| src | `string` | required | Base image URL |
| hoverSrc | `string` | required | Reveal image URL |
| alt | `string` | `''` | Alt text (wrapper carries it as role="img") |
| cellSize | `number` | `14` | Grid cell size (px, pre-guard) |
| trigger | `'hover' \| 'scroll'` | `'hover'` | What drives the reveal |
| duration | `number` | `600` | Full-reveal time budget (ms) |
| class | `string` | `''` | Extra classes |

## Edge Cases

- **Slow networks**: frames only draw once the reveal image has decoded (`naturalWidth` guard).
- **Huge containers**: the 4k-cell cap coarsens the grid rather than dropping frames.
- **Keyboard parity**: the reveal is decorative — both images share one alt, so removing the tab stop (a11y-linter clean) loses no information.
- **Reduced motion**: canvas never initialises visually; a plain crossfade does the job.

## Dependencies

Zero. Canvas 2D + IntersectionObserver + CSS.

## File Structure

```
src/lib/components/DotMatrixReveal.svelte   — component
src/lib/components/DotMatrixReveal.md       — this doc
src/lib/components/DotMatrixReveal.test.ts  — 6 DOM contract tests
src/routes/dotmatrixreveal/+page.svelte     — demo (hover + scroll variants)
```
