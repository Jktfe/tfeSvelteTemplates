# AnimatedText

## What Does It Do? (Plain English)

AnimatedText sets a phrase on a curve, with another one hiding behind it. Point at it and they swap: "Nobody touched the cake" becomes "It was like that already". A tap or the Enter key does the same.

It's for one phrase that stays put. To send lots of words or pictures moving along a line, use [PathMarquee](./PathMarquee.md).

## How It Works (Pseudo-Code)

```
draw an invisible curve
sit both phrases on it, in the same place
make the letters small enough for the longer one to fit

--second is 0: the first phrase shows
--second is 1: the second phrase shows

when someone points at it, or presses it:
    --second becomes 1
```

## The Core Concept: One Number Decides

Everything follows from a single CSS number:

```css
.first {
  opacity: calc(1 - var(--second));
  letter-spacing: calc(var(--second) * 0.3em);
}

.second {
  opacity: var(--second);
  letter-spacing: calc((1 - var(--second)) * 0.3em);
}
```

When `--second` goes from 0 to 1, the first phrase fades and spreads out while the second one appears and closes up. Pointing at it changes the number with `:hover`, and pressing it changes the number with a class. Neither needs to know about the letters.

## Use Your Own Curve

1. Draw a curve in Figma, Inkscape or any drawing app, and export it as an SVG.
2. Open the SVG in your code editor. It looks like this:

```html
<svg viewBox="0 0 400 130">
  <path d="M40 10Q200 190 360 10" />
</svg>
```

3. Copy `viewBox` into the `viewBox` prop, and `d` into the `path` prop.

The words sit on top of the curve, and read in the direction it was drawn. Leave room above it for the letters. The curve should be about as long as the drawing is wide, or longer.

## State Flow Diagram

```
        point at it, or press it
 first ──────────────────────────► second
   ▲                                  │
   └──── move away, or press again ───┘

 pressing it keeps the second phrase, even after the mouse has gone
 less motion: they swap at once
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `text` | `string` | — | The phrase people see first. |
| `swapText` | `string` | — | The one that takes its place. |
| `path` | `string` | a gentle wave | The curve to sit on: the `d="…"` of an SVG path. |
| `viewBox` | `string` | `'0 0 600 150'` | The size of the drawing the curve came from: left, top, width, height. |

The colour and font come from whatever it's inside. It's as wide as its space, and the words grow and shrink with it.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `originalText`, `morphedText` | `text`, `swapText`. Both are needed. |
| Drifting: `speed`, `direction`, `paused`, `repeat` | Gone. Use PathMarquee for words that travel. |
| `trigger` | Gone. Pointing and pressing both work. |
| `bind:morphed` | Gone. |
| `path` in a 1200 × 300 drawing | Pass `viewBox="0 0 1200 300"` as well. |
| `height` | Gone. The `viewBox` sets the shape. |
| `label`, `class` | Gone. |
| `--animated-text-…` colours, font and size | Gone. Set `color` and `font` on whatever it's inside. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| JavaScript is turned off | Pointing at it still swaps them. Pressing it doesn't. |
| Someone uses a touch screen | A tap swaps them, and another swaps them back. |
| Someone uses a keyboard | Tab reaches it, and Enter or Space swaps them. |
| Someone uses a screen reader | They hear both phrases as the name of one button. |
| Someone prefers less motion | They swap at once. |
| The phrase is long | The letters get smaller, so keep it short for phones. |
| The words are in Chinese, Japanese or Korean | They get smaller letters, because those are about twice as wide. |
| The words are in Arabic or Hebrew | Don't use this. Safari draws them backwards along a curve, and nothing we set changes that. |
| It goes inside a link or another button | Don't do that. It's already a button. |

## Dependencies

None beyond Svelte 5.20.

## File Structure

```
src/lib/components/AnimatedText.svelte    the component
src/lib/components/AnimatedText.md        this guide
src/lib/components/AnimatedText.test.ts   unit tests
src/routes/animated-text/+page.svelte     the demo
tests/animatedtext.spec.ts                browser tests
```
