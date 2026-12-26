# OrbitalRing

## What Does It Do? (Plain English)

Things go round in a circle, with something still in the middle.

**Pick it** for a bit of fun or decoration: logos round your own, faces round a team name. **Pick a plain list** for anything people need to read or find, as it is kinder to read something that isn't going round.

## How It Works (Pseudo-Code)

```
for each item:
  put it at the top of an invisible arm, the size of the circle
  CSS turns the arm once every `seconds`
  CSS turns the item back by the same amount, so it stays upright
  start both part of the way round: item 2 of 4 starts a quarter round
Pause, a mouse, or the keyboard: stop the animations where they are
```

## Size

The circle fills its space, up to 25rem across. Each item gets a square up to 5rem. Change either with CSS:

```svelte
<div style="--orbit-size: 18rem; --orbit-item: 4rem">
  <OrbitalRing {items}>...</OrbitalRing>
</div>
```

To draw a line for them to go round, set `--orbit-path` to a border: `--orbit-path: 1px dashed gray`.

## How Many Fit

Six or so words, or about ten small pictures. On a narrow phone, allow fewer. Nothing breaks with more, but they overlap.

## Stopping

The Pause button stops it and starts it again. It also holds still while a mouse is over it, or the keyboard is on something inside, so nobody has to chase a link. People who ask for less movement get it still, evenly spaced, with no button.

## State Flow Diagram

```
moving ── Pause, mouse or keyboard ──> still
   ^                                     │
   └────────── all let go ───────────────┘
less movement ──> still from the start
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `items` | `T[]` | required | What goes round. |
| `item` | `Snippet<[T, number]>` | required | Draws one item. |
| `center` | `Snippet` | none | Stays in the middle. |
| `label` | `string` | none | What the items are. Screen readers say this. |
| `seconds` | `number` | `20` | How long once round takes. |
| `reverse` | `boolean` | `false` | Goes the other way. |

## Edge Cases

- Adding or taking away an item starts them all again from the top, so they stay evenly spaced.
- No items draws an empty circle. One item goes round on its own.
- `seconds` of 0 or less uses 20.
- The list is read in the order you give it, wherever the items happen to be.

## Coming From the Old Version

- `spinDurationMs={20000}` is now `seconds={20}`.
- `direction="counter-clockwise"` is now `reverse`.
- `radius` and `itemSize` are now `--orbit-size` and `--orbit-item`.
- `autoSpin`, `pauseOnHover`, `counterRotateItems`, `startAngleDeg` and `class` have gone, as have the helper functions it exported.

## Dependencies

Svelte 5. Nothing else.

## File Structure

```
src/lib/components/OrbitalRing.svelte                  # the component
src/lib/components/OrbitalRing.md                      # this guide
src/lib/components/OrbitalRing.test.ts                 # tests
src/lib/components/OrbitalRingTestHarness.test.svelte  # used by the tests
src/routes/orbitalring/+page.svelte                    # demo
```
