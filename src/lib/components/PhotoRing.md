# PhotoRing — Technical Logic Explainer

## What Does It Do? (Plain English)

PhotoRing puts your pictures in a ring that you can spin, like a carousel at a fair. Drag it, swipe it, press a picture to bring it round, or use the buttons.

It suits a handful of pictures that go together, such as holiday photos or a small gallery.

## How It Works (Pseudo-Code)

```
for each picture:
  turn it to face its own way, then move it out from the middle

turn = how many pictures we've gone past
spin the whole ring by that much

on a drag:   turn a little for each little movement
on letting go: carry on to the nearest picture, or up to two further after a flick
on a button: turn by one
on pressing a picture: turn until it's at the front, the shorter way round
```

## The Core Concept: Turn, Then Move Out

All the pictures start in exactly the same place. One line of CSS puts each one on the ring:

```css
transform: rotateY(var(--place)) translateZ(…);
```

Stand in the middle of a room, turn to face a wall, and walk to it. If everyone turns a different way first, you end up in a ring. That's all this does.

## How Big Is the Ring?

The pictures should almost touch. A bit of school geometry says how far out that is: half a picture's width, divided by the tangent of half its share of the circle.

```ts
0.55 / Math.tan(Math.PI / count)
```

It would be `0.5` if they touched. The extra leaves a small gap. This gives the answer in picture widths, and CSS multiplies it by the real width. So nothing is measured, and the ring is right before any script has run.

## Going Round for Ever

`turn` never starts again from nought. After the last of six pictures it goes to 6, then 7, and so on. If it went back to 0, the ring would unwind all the way round the other way.

If you grab the ring while it's spinning, `turn` already holds where it was heading. So a drag starts by reading the angle that's on the screen. That's easy, because the `.stand` around the ring does the tipping, and the ring itself only spins.

`front` works out which picture that really is, for the words under the ring.

We've watched it spin in Chromium, but not in real Safari yet. The browser we test Safari with can't draw 3D.

## State Flow Diagram

```
             press a button or a picture
  resting ────────────────────────────────► spinning ──► resting
     │                                          ▲
     │ drag                                     │
     ▼                                          │ let go
  following your finger ────────────────────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `photos` | `Photo[]` | — | The pictures, as `{ src, alt }`. Six to twelve look best. |
| `label` | `string` | `'Photos'` | What the pictures are of, for screen readers. |
| `ratio` | `string` | `'4 / 3'` | The shape of every picture: its width, then its height. |

Each `alt` is shown under the ring as well, so keep it short.

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| A picture is another shape | It fills the space, and its edges are cropped. |
| There's only one picture | The buttons are hidden. |
| There are fewer than six pictures | It works, but there are gaps, or the far side is hidden. |
| There are a lot of pictures | The ring gets bigger and runs off the sides. You can still spin to them all. |
| It's in a narrow space | The pictures shrink to 60% of its width. |
| Someone swipes up or down on it, or pinches | The page scrolls or zooms, as usual. |
| Someone prefers less motion | The pictures change places without spinning. A drag still follows their finger. |
| Someone uses a screen reader | They get a list of every picture, and hear which one is at the front. |
| JavaScript is turned off | The pictures are in a row, to scroll sideways. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/PhotoRing.svelte  # the component
src/lib/components/PhotoRing.md      # this guide
tests/photoring.spec.ts              # tests in real browsers
src/routes/photoring/+page.svelte    # the demo page
```
