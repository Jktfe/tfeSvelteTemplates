# Wobble

## What Does It Do? (Plain English)

Put something in Wobble, and it wobbles when you scroll. Fling the page and it leans over, then rocks back and forth until it's still.

It's best on something that looks as if it might fall over, like a very tall pile of books.

It used to be called VelocityCurl.

## How It Works (Pseudo-Code)

```
when anything scrolls:
  start wobbling, unless it already is

on every frame:
  how far has it moved on the screen since the last frame?
  push the top over by that much
  the spring pulls it back
  lose a little speed
  lean everything over by the same amount
  if it's upright and has stopped: go to sleep
```

## The Core Concept: A Pretend Spring

Two numbers do all the work: how far over the top is, and how fast it's going.

```js
speed += ((push - lean) * 200 - speed * 5) * seconds;
lean += speed * seconds;
```

- **`(push - lean) * 200`** is the spring. The further the top is from where it should be, the harder it gets pulled.
- **`speed * 5`** slows it down a bit each time, so it doesn't rock for ever.

The top arrives with some speed left over, so it goes too far and has to come back. That's the wobble. Try changing 200 for a stiffer pile, or 5 for a wobblier one.

## Working Inside Anything That Scrolls

It never asks how far the page has scrolled. It asks where it is on the screen, and that changes whether the page is scrolling or a box around it.

A box's `scroll` event doesn't normally reach the window. `onscrollcapture` listens on the way down instead, so it hears about every one.

## Leaning, Not Falling

`skewX` slides the top sideways and leaves the bottom where it is. Flat things stay flat, so words lean like *italics* and you can still read them.

## State Flow Diagram

```
              something scrolls
  ┌────────┐ ───────────────────► ┌───────────┐
  │ asleep │                      │ wobbling  │ ◄─┐ every frame
  └────────┘ ◄─────────────────── └───────────┘ ──┘
              upright and stopped
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `Snippet` | — | What wobbles. |
| `amount` | `number` | `100` | How far the top leans over in a fast scroll, in pixels. It's never more than half the height. |
| `…rest` | `HTMLAttributes` | — | Anything else you'd put on a `<div>`, such as `class` or `id`. |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `amount={2}`, in degrees | `amount={100}`, in pixels |
| `mode="skew"` or `mode="rotateX"` | It always leans sideways, from the bottom. |
| `attack`, `release`, `disabledBelow` | Gone. The spring looks after itself. |
| It bent the same way whichever way you scrolled | It leans one way going down, and the other going up. |
| `createVelocitySampler` | Gone. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Someone prefers less motion | It stands perfectly still. |
| JavaScript is turned off | It stands perfectly still. |
| It's as wide as the page | The top can lean out past the edge. Leave some room, or put `overflow-x: clip` on its parent. |
| It holds a long page of text | The lean is hard to see. Wrap one card at a time instead. |
| There are lots of them | Each one works by itself while you scroll. A dozen or so is plenty. |
| Nothing is scrolling | It's asleep, and costs nothing. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/Wobble.svelte   # the component
src/lib/components/Wobble.md       # this guide
src/lib/components/Wobble.test.ts  # unit tests
tests/wobble.spec.ts               # tests in real browsers
src/routes/wobble/+page.svelte     # the demo page
```
