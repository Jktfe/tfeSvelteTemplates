# MomentumSlider

## What Does It Do? (Plain English)

MomentumSlider is a row of pictures with some weight to it. Give it a push, and it glides, slows down, and settles with one picture in the middle. The pictures at the sides turn to face you, and straighten up as they reach the middle.

You can push it with a finger, a mouse, a trackpad, the arrow keys or the buttons.

## How It Works (Pseudo-Code)

```
put the pictures in a row that scrolls
ask the browser to always stop with one in the middle
turn each picture by how far it is from the middle

when somebody drags with a mouse:
  scroll the row to match
when they let go:
  work out how far that push would carry it
  pick the picture nearest to there
  glide to it, a bit slower each moment

whenever the row moves:
  note which picture is in the middle
```

## The Core Concept: Let the Browser Do the Scrolling

Phones are already very good at sliding things. A row that scrolls has momentum, works with a trackpad, and never gets in the way of scrolling the page. Two lines of CSS make it stop neatly:

```css
scroll-snap-type: x mandatory; /* on the row */
scroll-snap-align: center;     /* on each picture */
```

So most of the script is for what browsers don't do: letting a mouse drag the row, and moving one picture at a time with the arrow keys.

## Where the Weight Comes From

Push something heavy across the floor, and it slows down gradually. Here's the whole trick: **each moment, cover a share of the distance that's left.** While there's a long way to go, that share is big. Near the end, it's tiny.

```js
at += left * (1 - Math.exp(-time / weight));
```

It has a useful side effect. The row sets off at a speed of `distance / weight`. So if we choose a distance of `speed × weight`, it sets off at exactly the speed of the hand that let it go, and you can't feel the join. Then we move the finishing line a little, so that it lands on a picture.

To make the row heavier, make `weight` bigger. It's near the top of the file.

## Turning to Face You

CSS can run an animation by *where something is* instead of by time. Each picture's animation starts as it comes in at one side of the row, and finishes as it leaves at the other. Halfway through, it's flat, and halfway is the middle of the row.

This is new, so some browsers don't have it yet. There, the pictures stay flat, and everything else works.

## State Flow Diagram

```
               drag with a mouse             let go
  ┌─────────┐ ──────────────────► ┌────────┐ ────────► ┌─────────┐
  │ settled │                     │ pulled │           │ gliding │
  └─────────┘ ◄──┐                └────────┘ ◄──────── └─────────┘
     │   ▲       │                           grab it        │
     │   │       └──────────────────────────────────────────┘
     │   │                          it arrives
     │   │ the browser stops it on a picture
     ▼   │
  ┌───────────┐
  │ scrolling │  a finger or a trackpad
  └───────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `photos` | `{ src: string; alt: string; title?: string; text?: string }[]` | Needed | The pictures, what's in each one, and any words to go underneath. |
| `index` | `number` | `0` | Which picture is in the middle, counting from 0. Use `bind:index` to read it, or to move the row yourself. |
| `label` | `string` | `'Photos'` | What the pictures are of, for screen readers. |

## Coming From the Old Version

| Before | Now |
|--------|-----|
| `items` | `photos` |
| `image` | `src`. Every picture needs one now, and an `alt` too. |
| `subtitle`, `description` | `text`, underneath the picture. |
| `eyebrow`, `color`, `id` | Gone. |
| `initialIndex` | `index` |
| `onSelect` | `bind:index` |
| The pop-up, and `onExpand` | Gone. For cards that open up, use MorphingDialog. |
| `cardWidth`, `cardGap` | Change `--width` and `gap` in the styles. |
| `ariaLabel` | `label` |
| `class` | Gone. Put a class on whatever it's inside. |
| `MomentumSlider/MomentumSlider.svelte` | `MomentumSlider.svelte`. It isn't in a folder of its own any more. |
| GSAP and `gsapMotion.ts` | Not needed any more. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| There are no pictures | It leaves an empty space, with no buttons. |
| There's only one | It sits in the middle, with no buttons. |
| Somebody catches it while it's gliding | It stops. A mouse, a finger or a trackpad can all take it from there. |
| Somebody scrolls the page while it's moving, starting on the row | The page scrolls, and the row carries on to where it was going. |
| Somebody presses an arrow key | It moves one picture, like the buttons. It counts even while the row is moving. |
| Somebody lets go outside the row | It still lets go. |
| Somebody lets go, but the page never hears about it, as when a right-click menu opens | It lets go the next time the mouse moves. |
| Somebody drags to the end | It stops at the last picture. For a row that never ends, use InfiniteCardSlider. |
| Your code changes `index` | The row glides to that picture. |
| Somebody prefers less motion | It goes straight there, and nothing turns. |
| There's no JavaScript | It still scrolls and stops on each picture. The buttons are hidden, as they wouldn't work. |
| A picture isn't 4 by 5 | It's cropped to fit. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/MomentumSlider.svelte   # the component
src/lib/components/MomentumSlider.md       # this guide
src/lib/components/MomentumSlider.test.ts  # unit tests
tests/momentumslider.spec.ts               # tests in real browsers
src/routes/momentumslider/+page.svelte     # the demo page
```
