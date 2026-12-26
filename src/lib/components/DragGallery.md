# DragGallery

## What Does It Do? (Plain English)

DragGallery is a strip of film negatives with a magnifying glass in the middle. Slide the film along, and whichever frame is under the glass turns into a proper photo. There's a large print of it above, with a few words underneath.

You give it ordinary photos. It makes the negatives.

## How It Works (Pseudo-Code)

```
put the photos in a row that scrolls
ask the browser to always stop with one in the middle
lay two coloured sheets on top, with a round hole in the middle

whenever the film moves:
  find the frame nearest the hole
  show that photo large

when somebody drags with a mouse:
  scroll the film to match
when they let go:
  slide to the nearest frame
```

## The Core Concept: Two Sheets With a Hole

A negative swaps every colour for its opposite: white for black, blue for orange. CSS can do that by laying a white sheet on top, and asking for the *difference* between the two:

```css
background: #fff;
mix-blend-mode: difference;
```

White take away white leaves black. White take away blue leaves yellow. Film is orange as well, so there's a second sheet for that.

Then we cut the same round hole in both. Through the hole, you see the photo as it really is. The film slides underneath, and the browser does the rest. There's no second set of pictures, and no code to swap them.

## Where It Is, and Where It's Going

The component remembers two numbers. `seen` is the frame under the glass right now. `index` is where the film is heading.

Why both? Press Next three times quickly, and the film is still near the first frame. If each press counted from there, you'd only move one. So the buttons count from where it's *heading*, and the large print shows where it *is*. That's why the prints flick past on the way.

## The Prints Don't Jump About

Some photos are tall, and some are wide. The large print always takes up the same space, and each photo fits inside it without being cropped. There's room for three lines of words too, so the film never moves up or down while you're trying to hold it.

If your words need more than three lines, change `min-height` on `figcaption`.

## State Flow Diagram

```
               drag with a mouse             let go
  ┌─────────┐ ──────────────────► ┌────────┐ ────────► ┌─────────┐
  │ settled │                     │ pulled │           │ sliding │
  └─────────┘ ◄──┐                └────────┘ ◄──────── └─────────┘
     │   ▲       │                           grab it        │
     │   │       └──────────────────────────────────────────┘
     │   │                          it arrives
     │   │ the browser stops it on a frame
     ▼   │
  ┌───────────┐
  │ scrolling │  a finger or a trackpad
  └───────────┘

  In every state, the large print shows the frame under the glass.
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `photos` | `{ src: string; alt: string; text?: string }[]` | Needed | Ordinary photos, what's in each one, and any words to go under the large print. |
| `index` | `number` | `0` | Which frame is under the glass, counting from 0. Use `bind:index` to read it, or to move the film yourself. |
| `label` | `string` | `'Photos'` | What the photos are of, for screen readers. |

## Coming From the Old Version

| Before | Now |
|--------|-----|
| A row of product cards | A strip of negatives, and a large print. For a row of cards, use MomentumSlider or InfiniteCardSlider. |
| `items` | `photos` |
| `image` | `src`. Every photo needs one now, and an `alt` too. |
| `title`, `subtitle` | `text`, under the large print. |
| `eyebrow`, `id` | Gone. |
| `initialIndex` | `index` |
| `onSelect` | `bind:index` |
| `cardWidth`, `cardGap` | Change `--tall` in the styles. |
| `ariaLabel` | `label` |
| `class` | Gone. Put a class on whatever it's inside. |
| `DragGallery/DragGallery.svelte` | `DragGallery.svelte`. It isn't in a folder of its own any more. |
| GSAP and `gsapMotion.ts` | Not needed any more. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| There are no photos | You get a blank piece of film, with no buttons. |
| There's only one | It sits under the glass, with no buttons. |
| Somebody presses a frame | It slides under the glass. |
| Somebody catches it while it's sliding | It stops. A mouse, a finger or a trackpad can all take it from there. |
| Somebody scrolls the page while it's moving, starting on the film | The page scrolls, and the film carries on to where it was going. |
| Somebody presses an arrow key | It moves one frame, like the buttons. It counts even while the film is moving. |
| Somebody lets go outside the film | It still lets go. |
| Somebody lets go, but the page never hears about it, as when a right-click menu opens | It lets go the next time the mouse moves. |
| Your code changes `index` | The film slides to that frame. |
| Somebody uses a screen reader | Each photo is described once, on the film. The large print is the same photo, so it isn't described again. |
| Somebody prefers less motion | It goes straight there. |
| There's no JavaScript | It's a row of ordinary photos that scrolls. The words under the prints aren't shown. |
| Your photos are huge | Each one is used small and large, but only downloaded once. 1000px wide is plenty. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/DragGallery.svelte   # the component
src/lib/components/DragGallery.md       # this guide
src/lib/components/DragGallery.test.ts  # unit tests
tests/draggallery.spec.ts               # tests in real browsers
src/routes/draggallery/+page.svelte     # the demo page
```
