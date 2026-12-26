# Marquee

## What Does It Do? (Plain English)

Marquee runs the same row of logos, quotes or headlines past you again and again. If you like, people can pull it along too. Drop a few elements inside `<Marquee>…</Marquee>` to get started. It works with Svelte 5 and does not need Tailwind or an animation library.

## How It Works (Pseudo-Code)

```text
measure the first group and the visible window
render enough copies to cover the window, plus one spare
slide the row by exactly one group, then repeat
if it's draggable, wind that slide on or back as the hand moves
let the reader pause, or switch to a still list for keyboard or reduced motion
```

## Why the Seam Stays Hidden

The gap after a group sits inside it, so it travels with the contents. At the end of one cycle, the next group is exactly where the first group started. Starting again looks the same. `duration` measures the time it takes to pass one group, not the whole window.

## How to Read It Without Motion

Hover pauses in place. Reach the rail with the keyboard or use **Pause motion** to see a still, scrollable list. The system’s reduced-motion preference also shows the still list, with no animation or copies on screen. Only the original is exposed to assistive technology.

## Pulling It Along

Add `draggable`, and people can pull the row with a mouse or a finger. Fling it, and it glides on for a moment before going back to its usual speed.

```svelte
<Marquee label="Holiday photos" draggable>
	<img src="/beach.jpg" alt="A sandy beach" height="200" />
	<img src="/forest.jpg" alt="A path through tall trees" height="200" />
</Marquee>
```

CSS is already moving the row, like a film that never stops. Dragging winds that same film on or back, so there's no second animation to keep in step. On a phone, swiping the other way still scrolls the page.

A link in the row still opens when it's clicked, but not when somebody lets go of a drag on top of it.

### Moving over from MarqueeDraggable

Marquee does its job now. Change the name, and add `draggable`:

```svelte
<!-- Before --> <MarqueeDraggable label="Photos">…</MarqueeDraggable>
<!-- After -->  <Marquee label="Photos" draggable>…</Marquee>
```

- `dragEnabled={false}` is a Marquee without `draggable`.
- `dragMomentum` has gone. A fling always glides on for a moment.
- The other settings keep their names. If you didn't set a `label`, it's now "Scrolling content".

## State Flow Diagram

```text
measured → looping ↔ pointer hover (still frame)
                 → pulled along → let go → glides → looping
                 ↔ manual pause or focused rail (scrollable list)
reduced motion  → still list, no loop
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | — | Presentational content to repeat, without element IDs. |
| `pauseOnHover` | `boolean` | `true` | Pause in place when a mouse hovers. Set `false` for the older default. |
| `vertical` | `boolean` | `false` | Travel up instead of left. |
| `draggable` | `boolean` | `false` | Let people pull the row along, or fling it. |
| `repeat` | `number` | `4` | Requested minimum copy count. The component adds copies if the window needs more. |
| `reverse` | `boolean` | `false` | Travel in the opposite direction. |
| `duration` | `number` | `40` | Seconds per group. |
| `label` | `string` | `'Scrolling content'` | Accessible name for this rail. |
| `class` | `string` | `''` | An optional class for the root wrapper. |

## Edge Cases

- Set `--gap` to change the space between items. For vertical scrolling, set `--marquee-height` to change the default `12rem` window.
- Visual copies are inert. Use non-interactive content such as logos and quotes, and don't put IDs in the repeated markup.
- A draggable vertical row keeps up and down swipes for itself, so don't make it as tall as a phone's screen.
- With no children, the component renders nothing. For a very long list, prefer a regular scroller over repeatedly rendering dozens of elements.

## Dependencies

Svelte 5 only. All motion and styles live in `Marquee.svelte`.

## File Structure

- `Marquee.svelte` — copy this file.
- `Marquee.test.ts` — behaviour tests.
- `tests/marquee-drag.spec.ts` — dragging, in real browsers.
- `src/routes/marquee/+page.svelte` — live examples.
