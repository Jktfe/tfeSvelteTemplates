# RangeSlider

## What Does It Do? (Plain English)

It lets people choose two numbers on one line: a lowest and a highest. It's good for prices, dates, ages and porridge.

**Think of it like:** Goldilocks. She doesn't want one exact temperature. She wants "not too cold, and not too hot".

## How It Works (Pseudo-Code)

```
draw a line, and colour in the part between the two numbers
put two real range inputs on top, one over the other
cut each one off halfway between the handles, so a press goes to the nearest

when a handle moves:
  if they were both in the same place: move the one on the side you're pulling towards
  if it has gone past the other one: stop it there
  write both numbers, and colour in the new part

when a finger lands on it:
  remember both numbers
  if the browser says "they were only scrolling": put them both back
```

## Two Inputs in One Place

HTML has no input with two handles, so this is two ordinary ones, lying on top of each other. The browser looks after dragging, the arrow keys and screen readers for each of them.

The trouble with that is usually the one on top: it catches every press. Here, `clip-path` cuts them both off at the halfway point. The left half of the line belongs to one input, and the right half to the other.

```
 ───────●─────────────────●───────
   the lower one   ┊  the higher one
                halfway
```

When both handles are in the same place, they look like one, and nobody could know which they'd picked up. So it waits to see which way you pull. Pull down, and the lower one comes with you. Pull up, and it's the higher one.

## In a Form

Give it a `name`, and both numbers are sent under it, the lower one first:

```ts
const [low, high] = data.getAll('gold').map(Number);
```

A reset button puts both back to where they started.

## Naming the Handles

Screen readers call them "Porridge, lowest" and "Porridge, highest". Change the last word with `lowLabel` and `highLabel`, such as "coolest" and "hottest", or put them in another language.

## Colours

It follows the page's light or dark theme. Set `--range-colour` on something around it for the line and the edges of the handles. `--range-ink` is for the words and the keyboard's outline.

## Coming From the Old Version

| Before | Now |
|---|---|
| `bind:value={price}`, with `price.min` and `price.max` | `bind:low={cheapest}` and `bind:high={dearest}` |
| A bubble above each handle | Both numbers are always shown, beside the label |
| `largeStep`, with Shift and an arrow | Page Up and Page Down take bigger steps |
| `class` | Gone. Style something around it instead |

## State Flow Diagram

```
 waiting ── press or drag ──► the nearest handle moves ──► waiting
    │                                 │
    │                                 ├── it meets the other one ──► it stops there
    │                                 │
    │                                 └── it was a finger, only scrolling ──► both go back
    │
    └── Tab to a handle, then an arrow key ──► that handle moves ──► waiting
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` | — | What they're choosing. Everybody sees it. |
| `low` | `number` | `min` | The lower number. Use `bind:low`. |
| `high` | `number` | `max` | The higher number. Use `bind:high`. |
| `min` | `number` | `0` | The lowest they can choose. |
| `max` | `number` | `100` | The highest they can choose. |
| `step` | `number` | `1` | How far each press of an arrow key goes. |
| `format` | `(n) => string` | just the number | How to write each number. |
| `lowLabel` | `string` | `'lowest'` | What screen readers call the lower handle, after the label. |
| `highLabel` | `string` | `'highest'` | The same, for the higher one. |
| `name` | `string` | — | In a form, both are sent under this name. |
| `disabled` | `boolean` | `false` | Nobody can move it, and it isn't sent. |

## Edge Cases

| Situation | What happens |
|---|---|
| Both handles are in the same place | Pull either way, and the right one moves. With the keyboard, Tab chooses between them. |
| Somebody scrolls the page, starting on the line | The page scrolls, and both numbers go back to what they were. |
| The page reads right to left | It all turns round. The arrow keys do whatever the browser does: in WebKit, the left arrow still goes down. On browsers from before about 2023, a press may go to the wrong handle there. |
| High-contrast mode | The line gets an edge, and the filled part uses the computer's own highlight colour. |
| You set `low` above `high` yourself | It shows what you gave it. The next move of a handle puts it right. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/RangeSlider.svelte       the component
src/lib/components/RangeSlider.md           this guide
src/lib/components/RangeSlider.test.ts      quick tests
src/routes/rangeslider/+page.svelte         the demo
tests/range-slider.spec.ts                  tests in real browsers
```
