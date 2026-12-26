# PathMarquee

## What Does It Do? (Plain English)

PathMarquee sends pictures or words travelling along any line you can draw: a wave, a heart, a loop-the-loop. Put your mouse over it and everything slows down so you can look.

For one phrase that sits still on a curve, use [AnimatedText](./AnimatedText.md).

## How It Works (Pseudo-Code)

```text
show the list a few times, evenly spaced along the line
CSS moves every item from 0% to 100% of the line, for ever
scale the line and its items together to fit the space
mouse over  → ease to a slower speed
paused → ease to a stop
Tab to a link inside → ease to a stop, and show that item in the middle
```

## Use Your Own Line

1. Draw a line in Figma, Inkscape or any drawing app, and export it as an SVG.
2. Open the SVG in your code editor. It looks like this:

```html
<svg viewBox="0 0 600 300">
  <path d="M 0 150 Q 150 0 300 150 T 600 150" />
</svg>
```

3. Copy `viewBox` into the `viewBox` prop, and `d` into the `path` prop.

Turn on `showPath` while you're setting it up, so you can see the line.

**Does your line have two ends?** Start and finish it outside the `viewBox`, so items arrive and leave out of sight. A line that ends with `Z` joins up with its start, so items go round for ever.

**Not enough items, or too many?** Change `repeat`. They're always evenly spaced, so wide items need a lower number.

## Why CSS Does the Moving

`offset-path` tells the browser which line to follow, and `offset-distance` says how far along it to be. The animation takes `offset-distance` from 0% to 100%. JavaScript measures the space and changes the speed, but never works out where an item is.

`z-index` rises along the way too. That's why items pass over each other where a line crosses itself.

## State Flow Diagram

```text
moving ── mouse over ──▶ slow ── mouse leaves ──▶ moving
moving ── Pause ──▶ stopped
moving ── Tab to a link inside ──▶ stopped, with that item in the middle
reduced motion ──▶ still, spread out along the line
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `T[]` | — | What travels along the line. |
| `children` | `Snippet<[T]>` | — | How to draw one item. |
| `path` | `string` | — | The line: the `d` of an SVG path. |
| `viewBox` | `string` | `'0 0 100 100'` | The size of the drawing the line came from. |
| `duration` | `number` | `30` | Seconds for one trip along the line. |
| `repeat` | `number` | `3` | How many times to show the list. |
| `reverse` | `boolean` | `false` | Travel the other way. |
| `hoverSpeed` | `number` | `0.25` | Speed under the mouse. `1` is full speed, `0` stops. |
| `turn` | `boolean` | `true` | Turn items to follow the line. `false` keeps them upright. |
| `showPath` | `boolean` | `false` | Draw the line too. |
| `label` | `string` | `'Moving gallery'` | What this is, for screen readers. |
| `class` | `string` | `''` | A class for the outer element. |

Set `--path-marquee-line` to change the colour of the drawn line.

## Edge Cases

- **On a phone:** the whole picture shrinks to fit, items included. If words get too small, use a squarer line or bigger text.
- **Anything outside the `viewBox` is cut off.** Leave room around the line for your items.
- **Items are shown more than once,** so don't give anything inside them an `id`.
- **Links and buttons work in every copy,** but screen readers and Tab only meet the first one. Press Tab, and its item steps into the middle, because it might have been out of sight.
- **Before JavaScript loads,** items already move, at the size the line was drawn.

## Dependencies

Svelte only. The idea comes from [Marquee Along SVG Path](https://www.fancycomponents.dev/docs/components/blocks/marquee-along-svg-path) by Fancy Components. This version is written from scratch, and leaves out dragging and speeding up as you scroll.

## File Structure

- `PathMarquee.svelte` — copy this file.
- `PathMarquee.test.ts` and `tests/path-marquee.spec.ts` — tests.
- `src/routes/pathmarquee/+page.svelte` — live examples.
