# PerspectiveGrid

## What Does It Do? (Plain English)

It puts a floor of lines behind your words, running off to the horizon and rolling towards you.

Use it for a headline with somewhere behind it, and nothing to press. For tiles that answer a tap, use RippleGrid. For soft colour with no direction, use AuroraBackdrop.

## How It Works (Pseudo-Code)

```
a very large element with two striped gradients: that's the grid
tilt it back with rotateX, inside a window with perspective
slide it by exactly one square, and start again
fade the far end out with a mask
```

## The Endless Floor

The floor never really goes anywhere. It slides one square towards you and jumps back, and because one square looks like the next, the jump can't be seen. The slide is part of `transform`, so the browser doesn't repaint the lines on every frame.

## The Horizon

A floor tilted 75° with `perspective: 300px` meets its horizon 80px above the point you look from, so the window looks from 80px down. That keeps the horizon at the window's top edge at any size. The mask hides the far lines, which would otherwise shimmer.

## State Flow Diagram

```
rolling ──paused──▶ held where it was ──not paused──▶ rolling
less movement: still
off screen: not drawn, where the browser can
```

## Props Reference

| Prop | Type | Default | Description |
|---|---|---|---|
| children | `Snippet` | required | What sits on top of the floor |
| paused | `boolean` | `false` | Holds the floor still |

CSS variables, set on anything around it:

| Variable | Default | What it changes |
|---|---|---|
| `--tfe-floor-line` | violet in light, pale blue in dark | The colour of the lines |
| `--tfe-floor-size` | `64px` | The size of a square |
| `--tfe-floor-duration` | `1.6s` | How long one square takes to arrive |
| `--tfe-floor-horizon` | `50%` | How far down the horizon is |

## Coming From the Old Version

| Before | Now |
|---|---|
| `intensity` | `--tfe-floor-size` and `--tfe-floor-duration` |
| `mode` | `--tfe-floor-line`. The neon glow has gone |
| `ceiling` | Gone. There's just the floor |
| `opacity` | Give the line colour some see-through |
| `class` | Style something around it instead |
| `pickIntensity` and the other helpers | Gone |

It no longer forces white lines on a dark box: it takes the page's background, and follows its light or dark theme.

## Edge Cases

- **Height**: the floor is as tall as your content, so give that some room.
- **Its own background**: put it on an element around the component.
- **Older browsers**: without `content-visibility` it's simply drawn all the time.
- **Off screen**: only the floor is skipped, never your words.

## Dependencies

None.

## File Structure

```
src/lib/components/PerspectiveGrid.svelte            the component
src/lib/components/PerspectiveGrid.md                this guide
src/lib/components/PerspectiveGrid.test.ts           unit tests
src/lib/components/PerspectiveGridTestHarness.test.svelte
tests/perspectivegrid.spec.ts                        tests in a real browser
src/routes/perspectivegrid/+page.svelte              the demo
```
