# PhotoCube — Technical Logic Explainer

## What Does It Do? (Plain English)

PhotoCube puts six pictures on the sides of a cube, like the photo cubes people keep on a desk. Drag it any way you like, press a side to bring it to the front, or use the buttons.

It suits a small set of pictures that go together. For more than six, use PhotoRing.

## How It Works (Pseudo-Code)

```
for each of the six pictures:
  turn it to face its own way, then move it out by half the cube

keep two numbers: tip (up or down) and turn (left or right)

on a drag:            change both numbers to follow the pointer
on a flick:           carry on, by a quarter turn at most
on letting go:        work out which side is nearest the front, and show it
on a button or press: show that side

to show a side: set tip and turn to the angles that bring it to the front
```

## The Core Concept: Six Pictures, Folded Into a Box

All six pictures start in the same place. Each one turns to face its own way, then moves out by half the width of the cube, so the edges meet.

```css
transform: var(--face) translateZ(calc(var(--width) / 2));
```

Only the cube moves after that. `transform-style: preserve-3d` keeps the six sides in place as it turns. Without it, the browser would press them flat.

## Two Numbers Do Everything

`tip` and `turn` say which way the cube is facing, and nothing else is kept. The picture at the front is worked out from them, so the words under the cube always match what you see.

If you grab the cube while it's still turning, the numbers already say where it was heading. So a drag starts by reading the angles that are on the screen. That's easy, because the `.stand` around the cube holds it at a slant, and the cube itself only tips and turns.

`tip` stops at the top and the bottom, so the cube can't end up upside down. `turn` can go on for ever.

## The Right Way Up

When the top comes to the front, its picture could be sideways, depending on how the cube was turned at the time. So `show` also straightens `turn`, whichever way round is shorter. That's the little twist you see as it settles.

We've watched it turn in Chromium, but not in real Safari yet. The browser we test Safari with can't draw 3D.

## State Flow Diagram

```
              press a button or a side
  resting ────────────────────────────────► turning ──► resting
     │                                         ▲
     │ drag                                    │
     ▼                                         │ let go
  following your pointer ──────────────────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `photos` | `Photo[]` | — | Six pictures, as `{ src, alt }`: the front, right, back, left, top and bottom. With fewer, they repeat. |
| `label` | `string` | `'Photos'` | What the pictures are of, for screen readers. |

Each `alt` is shown under the cube as well, so keep it short.

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| A picture isn't square | It fills the side, and its edges are cropped. |
| There are fewer than six pictures | They repeat, so there are no holes in the cube. |
| There's only one picture | It's on every side, and the buttons are hidden. |
| There are more than six pictures | Only the first six are shown. |
| It's in a narrow space | The cube shrinks to 55% of its width. |
| Someone swipes up or down on a phone | The page scrolls, as usual. A swipe that starts sideways can then tip the cube too. |
| Someone pinches to zoom | The page zooms, as usual. |
| Someone prefers less motion | The sides change without turning. A drag still follows their pointer. |
| Someone uses a screen reader | They get a list of the pictures, and hear which one is at the front. |
| JavaScript is turned off | The pictures are in a row, to scroll sideways. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/PhotoCube.svelte  # the component
src/lib/components/PhotoCube.md      # this guide
tests/photocube.spec.ts              # tests in real browsers
src/routes/photocube/+page.svelte    # the demo page
```
