# DotMatrixReveal

## What Does It Do? (Plain English)

A picture with a second one hiding behind it. The second comes through as a spreading circle of growing dots. A mouse gets a preview by pointing. A tap, a click or Enter keeps it up, and another puts the first picture back.

Use it for a before and after, a question and its answer, or a picture with a punchline. For something that should appear as the page is scrolled, use ScrollReveal. For a game where the reader uncovers a picture, use ScratchToReveal.

## How It Works (Pseudo-Code)

```
a button holds both pictures, the second on top
shown = pressed, or a mouse is over it
CSS: the second picture is masked by
     a grid of dots that swell, AND a circle that spreads from where you pointed
     one number, 0 to 1, drives both
```

## The Dots Are a Mask

Two `radial-gradient` layers are intersected: a small tile that repeats as the grid of dots, and one big circle. `@property` tells the browser that the spread is a number, so it can animate it. There's no canvas and no animation loop, and the script only remembers whether it's pressed and where the circle should start.

All the dots inside the circle swell together as the circle spreads, so the edge is soft and dotted.

## Pressing, Pointing and Touch

A second press puts the first picture back even though the mouse is still on it. The preview then waits until the mouse has left and come back. A finger never previews: it presses.

## State Flow Diagram

```
first ──mouse over──▶ peeking ──mouse away──▶ first
first or peeking ──press──▶ kept ──press──▶ first
```

## Props Reference

| Prop | Type | Default | Description |
|---|---|---|---|
| src | `string` | required | The picture on show |
| alt | `string` | required | What it shows |
| revealSrc | `string` | required | The picture behind it, best in the same shape |
| revealAlt | `string` | required | What that one shows |

Two CSS variables, set on anything around it:

| Variable | Default | What it changes |
|---|---|---|
| `--dot-matrix-size` | `14px` | The spacing of the dots |
| `--dot-matrix-duration` | `600ms` | How long the spread takes |

## Coming From the Old Version

| Before | Now |
|---|---|
| `hoverSrc` | `revealSrc`, with its own `revealAlt` |
| `alt` (one for both) | `alt` and `revealAlt`, both required |
| `trigger="scroll"` | Gone. ScrollReveal does arriving |
| `cellSize` | `--dot-matrix-size` |
| `duration` | `--dot-matrix-duration` |
| `class` | Gone. Wrap it instead |

One honest difference: the old one grew its squares one after another around the pointer, and followed it. Now all the dots inside a spreading circle swell together, from where the pointer arrived.

## Edge Cases

- **Screen readers**: the button is named after whichever picture is on show, so each one's description is heard only while it's visible. Whether a screen reader reads out the new name by itself hasn't been tried.
- **Less movement**: the second picture simply appears, with no dots.
- **Older browsers**: without CSS masks the pictures swap. Without `@property` the dots are skipped and they swap too.
- **Different shapes**: the first picture sets the size, and the second is cropped to fill it.
- **Choosing a pair**: two pictures work best when they're the same shape and share something that stays put, like the plate in the demo.
- **A form**: it's `type="button"`, so pressing it never submits anything.
- **Before the JavaScript arrives**: the first picture is there, and the button does nothing yet.

## Dependencies

None.

## File Structure

```
src/lib/components/DotMatrixReveal.svelte   the component
src/lib/components/DotMatrixReveal.md       this guide
src/lib/components/DotMatrixReveal.test.ts  unit tests
src/routes/dotmatrixreveal/+page.svelte     the demo
static/img/photos/                          the demo's photographs
```
