# MagneticButton

## What Does It Do? (Plain English)

MagneticButton pulls a button towards your pointer as you get near, as if one of you were a magnet. Turn the magnet round, and the button backs away instead.

## How It Works (Pseudo-Code)

```
when the pointer moves, anywhere on the page:
  how far is it from the middle of the button's home?
  how near is it to the edge?
  the nearer it is, the stronger the pull
  shift the button part of the way there

when the pointer goes out of reach:
  shift by nothing, and let CSS spring it home
```

## The Core Concept: Something That Stays Still

The button is wrapped twice. The outer part is its **home**, which never moves. The inner part does the moving.

Every sum is measured from home. If we measured the part that moves, each step would change the next answer, and the button would chase itself and shake.

## A Pull That Fades

```js
const strength = pull * Math.max(0, 1 - gap / reach);
```

`gap` is how far the pointer is from the button's edge. On the button it's 0, so you get the full pull. At the end of its `reach`, the pull is 0, so the button never jumps when you come into range.

## State Flow Diagram

```
           pointer comes within reach
  ┌──────┐ ─────────────────────────► ┌───────────┐
  │ home │                            │ following │ ◄─┐ every move
  └──────┘ ◄───────────────────────── └───────────┘ ──┘
           pointer leaves, and it springs back
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `Snippet` | — | The button or link to move. |
| `pull` | `number` | `0.5` | How far it follows the pointer: 0.5 is half-way. Below 0, it backs away instead. |
| `reach` | `number` | `100` | How near the pointer has to be before it notices, in pixels. |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `strength={0.3}` | `pull={0.5}`. The old one only ever moved about 6 pixels, so try the default first. |
| `radius`, measured from the middle | `reach`, measured from the edge |
| `damping` | Gone. The spring is in the CSS. |
| An invisible box round the button | Gone. It used to cover links nearby, so you couldn't click them. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Someone uses a finger | It stays still, and taps work as usual. |
| Someone uses a keyboard | It stays still, and works as usual. |
| Someone prefers less motion | It stays still. |
| `pull` is below 0 | It backs away, and can dodge a click near its edge. That's fine for a joke, but don't use it on anything people need. Don't go below about `-0.8`. |
| The page scrolls while the mouse stays still | It stays where it was until the mouse next moves. |
| `pull` is more than 1 | It goes past the pointer, which looks odd. |
| There are lots of them | Each one measures itself whenever the pointer moves. A handful is plenty. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/MagneticButton.svelte   # the component
src/lib/components/MagneticButton.md       # this guide
src/lib/components/MagneticButton.test.ts  # unit tests
tests/magneticbutton.spec.ts               # tests in real browsers
src/routes/magneticbutton/+page.svelte     # the demo page
```
