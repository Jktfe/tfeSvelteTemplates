# Slider

## What Does It Do? (Plain English)

It lets people choose a number by sliding a handle. The number is always there beside the label, so a finger never covers it.

**Think of it like:** a jug of custard. You don't measure it, you tip it until it looks right.

## How It Works (Pseudo-Code)

```
draw a line, and colour it in as far as the number
put a real range input on top, see-through apart from its handle

when it moves:
  write the new number, colour in more or less of the line

when a finger lands on it:
  remember the number
  if the browser says "they were only scrolling": put the number back
```

## Why It's a Real Input

The browser already knows how to do a slider. It follows a mouse or a finger, and answers the arrow keys, Home, End, Page Up and Page Down. It tells a screen reader what it is, turns round on a right-to-left page, and sends its number in a form.

So this only changes how it looks. The input's own line is hidden, and ours is drawn behind it.

## Writing the Number

`format` turns the number into words. Everybody gets the same ones: they're shown beside the label, and a screen reader says them too.

```svelte
<Slider bind:value={gravity} label="Gravity" max={3} step={0.1} format={(n) => (n === 0 ? 'off' : `${n} g`)} />
```

## In a Form

Give it a `name`, and it's sent like any other answer. A reset button puts it back to the number it started with.

Anything else you add goes straight to the input, such as `disabled`, or `onchange` to hear about it once they let go.

## Colours

It follows the page's light or dark theme. Set `--slider-colour` on something around it for the line and the edge of the handle. `--slider-ink` is for the words and the keyboard's outline.

## Coming From the Old Version

| Before | Now |
|---|---|
| `showValue`, and a bubble above the handle | The number is always shown, beside the label |
| `formatValue` | `format` |
| `onChange` | `oninput`, or `onchange` for when they let go. Both get the input's own event |
| `size`, `variant` | Gone. Set `--slider-colour` for a colour of your own |
| `ariaLabel` | `label`, which everybody can see |
| `class` | Goes to the input now. Style something around it instead |

## State Flow Diagram

```
 waiting ── press, drag or arrow key ──► the number changes ──► waiting
                      │
                      └── it was a finger, only scrolling the page ──► the old number comes back
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` | — | What they're choosing. Everybody sees it. |
| `value` | `number` | the lowest | The number. Use `bind:value`. |
| `min` | `number` | `0` | The lowest number. |
| `max` | `number` | `100` | The highest number. |
| `step` | `number` | `1` | How far each press of an arrow key goes. |
| `format` | `(n) => string` | just the number | How to write the number. |
| anything else | | | Goes to the input, such as `name` or `disabled`. |

## Edge Cases

| Situation | What happens |
|---|---|
| Somebody scrolls the page, starting on the slider | The page scrolls, and the number goes back to what it was. |
| The number is too high or too low to begin with | The handle stays at that end. A page that comes from the server corrects the number as it loads. If the slider is added later, the words show your number until somebody moves it. |
| The words are long | They wrap, and the line stays below them. |
| The page reads right to left | The lowest number is on the right. The arrow keys do whatever the browser does: in WebKit, the left arrow still goes down. |
| High-contrast mode | The line gets an edge, and the filled part uses the computer's own highlight colour. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/Slider.svelte       the component
src/lib/components/Slider.md           this guide
src/lib/components/Slider.test.ts      quick tests
src/routes/slider/+page.svelte         the demo
tests/slider.spec.ts                   tests in real browsers
```
