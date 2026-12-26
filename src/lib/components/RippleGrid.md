# RippleGrid

## What Does It Do? (Plain English)

Press a tile to send a wave of light through its neighbours. Try two corners
in quick succession and watch the waves meet. Use the arrow keys to move
and Enter or Space to play. The pattern at rest hints at the chosen shape.

The demo calls `grid.preview()` when the grid first comes into view. Bind the
instance with `bind:this={grid}` to do the same. The preview plays once, leaves
focus alone and skips the callback. It respects reduced motion.

If upgrading an older copy, the unused module exports `cellIntensity`,
`composeRipples` and `isReducedMotion` have been removed. CSS handles the
pulse and Svelte provides `prefersReducedMotion`. All component props remain.

## How It Works (Pseudo-Code)

```
Add the pressed tile to the list of wave origins.
Keep only the latest maxConcurrent origins.
For each tile, delay its pulse by distance / rippleSpeed seconds.
Remove each wave after its last tile settles.
```

The straight-line distance makes circles. Counting horizontal and vertical
steps gives diamonds. Taking the larger of the two gives squares.
Each pulse uses CSS animation. Overlapping pulses brighten each other.

## State Flow Diagram

```
Resting pattern → tap, Enter or Space → timed pulses → resting pattern
Arrow keys → focus the adjacent tile without starting a wave
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `cols` | `number` | `20` | Columns. |
| `rows` | `number` | `12` | Rows. |
| `cellSize` | `number` | `24` | Cell edge length (px). |
| `gap` | `number` | `2` | Gap between cells (px). |
| `colour` | `string` | `'#6366f1'` | Accent colour for the pulse. Any CSS colour. |
| `rippleDuration` | `number` | `700` | Per-cell pulse duration (ms). |
| `rippleSpeed` | `number` | `12` | Wave speed in cells per second. Higher = faster wavefront. |
| `maxConcurrent` | `number` | `3` | Cap on simultaneous ripples. Caps total CSS layer count. |
| `distanceMode` | `'manhattan' \| 'chebyshev' \| 'euclidean'` | `'euclidean'` | Wavefront geometry. |
| `variant` | `'rect' \| 'hex'` | `'rect'` | Hex offsets odd rows by half a cell. |
| `ariaLabel` | `string` | descriptive default | Grid-level aria-label. |
| `onRipple` | `(e: { row, col }) => void` | — | Callback per fired ripple. |
| `class` | `string` | `''` | Extra wrapper classes. |

## Edge Cases

With reduced motion, only the chosen tile brightens. The callback still
receives its zero-based row and column. A grid wider than its parent scrolls
sideways, keeping each tile at full size. Arrow keys reveal the focused tile.

Choose a bright pulse colour against the navy background. A speed of zero
makes every tile pulse together. Set maxConcurrent to zero for callbacks alone.

## Dependencies

Only Svelte.

## File Structure

Copy `RippleGrid.svelte` into your components folder. The shape calculations
and CSS live in the same file.
