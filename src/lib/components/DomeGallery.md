# DomeGallery

## What Does It Do? (Plain English)

DomeGallery is a globe covered in pictures, all the way to the top and bottom. Drag it any way you like. Let go while it's moving, and it carries on. Press a picture to see it large, with its description underneath.

## How It Works (Pseudo-Code)

```
make 11 rows of places, from the middle of the globe to the top and bottom
share the pictures out between them
for each place:
  turn to face its own way
  move out from the middle, to the edge of the globe
  trim the sides, to fit against its neighbours

when someone drags:
  turn and tip the globe to match
when they let go:
  let it carry on, further if they were quick

when someone presses a picture:
  show it large, in the browser's own dialog
```

## The Core Concept: Turn, Then Step Out

Imagine standing in the middle of a room. Turn to face a direction, take four steps forward, and stick a photo there. Go back, turn a little more, and do it again. You end up with a ring of photos.

CSS does the same, and tilts up and down as well, so the ring becomes a globe:

```css
transform: rotateY(var(--across)) rotateX(var(--up)) translateZ(var(--depth));
```

The pictures never move after that. Dragging only changes two numbers for the whole globe: how far round it has turned, and how far it has tipped.

## Getting to the Top

Square pictures don't fit on a globe. Near the top, the rows get shorter, so squares either overlap or leave holes. Peel an orange, and you'll see how to fix it: each piece gets narrower towards the end.

So each picture has two widths, one for its top edge and one for its bottom edge, and `clip-path` trims it to that shape. Rows near the top have fewer pictures too. The last hole is round, and one round picture fills it.

## Letting Go of a Spinning Globe

There's no physics here. While you drag, the globe follows your finger. When you let go, we add more to both angles, depending on how fast you were going. A CSS transition covers that last part, and slows down as it gets there.

Put a finger on it while it's still turning, and it stops where you caught it, because we read its angles from the screen. That press doesn't open a picture. The next one does.

On a phone, a swipe up or down has to scroll the page, or people would get stuck. So a finger has to start sideways. After that it can go any way it likes.

## Repeats, Without Repeating Yourself

There are 136 places, and you probably have fewer pictures, so they repeat. Each place gets the picture whose nearest copy is furthest away, so you don't see two the same side by side.

But nobody wants to Tab past the same mountain six times.

Only the first copy of each picture can be reached with Tab or heard by a screen reader. The rest are there for looks, though you can still press them.

## State Flow Diagram

```
             press and move                 let go
  ┌───────┐ ───────────────► ┌──────────┐ ──────────► ┌──────────┐
  │ still │                  │ dragging │             │ coasting │
  └───────┘ ◄──┐             └──────────┘ ◄────────── └──────────┘
      │        │                            grab it         │
      │        └────────────────────────────────────────────┘
      │ press a picture                 after a second
      ▼
  ┌───────────────┐
  │ large picture │ ──► Escape, or press anywhere ──► still
  └───────────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `photos` | `{ src: string; alt: string }[]` | Needed | The pictures, and what's in each one. They repeat until the globe is covered. |
| `label` | `string` | `'Photos'` | What the pictures are of, for screen readers. |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `images` | `photos`. Each one needs a `src` and an `alt`, not just an address. |
| It filled a box with a height | It sets its own height. Take the box away. |
| Pictures had rounded corners | They're trimmed to fit together, with straight edges. |
| `grayscale`, on unless you turned it off | Gone. Pictures keep their colours. For grey ones, add `filter: grayscale(1)` to `li img`. |
| `overlayBlurColor` | Gone. It's a whole globe now, so there are no edges to blur. |
| `segments`, `fit`, `fitBasis`, `minRadius`, `maxRadius`, `padFactor` | Gone. To change the size, change `--size` in the styles. |
| `dragSensitivity`, `dragDampening`, `maxVerticalRotationDeg` | Gone. It turns every way, and tips right up to the top and bottom. |
| `enlargeTransitionMs`, `openedImageWidth`, `openedImageHeight`, `imageBorderRadius`, `openedImageBorderRadius` | Gone. They're all in the styles. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| There are no pictures | It leaves an empty space. |
| There are more than 136 pictures | They get smaller to make room, so every picture is still there. |
| Someone swipes up or down on a phone | The page scrolls as usual. To turn the globe, they start sideways. |
| Someone tips it all the way | It stops at the top or bottom, so the pictures never end up upside down for good. |
| Someone presses a picture while the globe is spinning | The globe stops. They press again to open one. |
| Someone uses Tab | The globe turns to show the picture they're on. |
| Someone prefers less motion | It still follows a drag, and stops where they let go. |
| There's no JavaScript | The pictures sit in rows, once each. |
| A picture isn't square | It's cropped on the globe, and shown whole when it's large. |
| Your pictures are huge | They're all on the page at once, so use small ones. 600px squares are plenty. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/DomeGallery.svelte   # the component
src/lib/components/DomeGallery.md       # this guide
src/lib/components/DomeGallery.test.ts  # unit tests
tests/domegallery.spec.ts               # tests in real browsers
src/routes/domegallery/+page.svelte     # the demo page
```
