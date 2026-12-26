# CardStackMotionFlip

## What Does It Do? (Plain English)

CardStackMotionFlip is a deck of cards. Drag the top one left or right and let go, and it flies off and tucks in at the back. Previous and Next do the same without dragging.

It suits a handful of things to look at one by one. To see the edges of them all at once, use CardStack.

## How It Works (Pseudo-Code)

```
keep one number: how many times the deck has moved on

each card's place = its own number - how far the deck has moved, going round
CSS makes each place a little lower and smaller than the one in front

on Next, or a drag that goes far enough:
  fly the top card out to the side, then in at the back
  move the deck on by one

on Previous:
  move the deck back by one
  fly the back card out to the side, then in on top
```

## The Core Concept: One Number Moves the Deck

The cards never swap places in the page. Each one works out its own place from a single number, `turn`. When `turn` goes up by one, every card moves one place forward, and the one at the front finds itself at the back.

CSS turns a place into a position:

```css
transform: translateY(calc(var(--back) * 1rem)) scale(calc(1 - var(--back) * 0.06));
```

Only three places look different. From the third back, the cards hide behind each other.

## Flying Out and Back In

Sliding straight from the front to the back would look wrong, as the card would pass through all the others. So it goes out to the side first. While it's out there, clear of the deck, it changes from being on top to being underneath.

The browser's own `animate()` does this. We tell it where the card starts and how far out it goes, and leave out where it ends. The browser then finishes wherever the styles say the card belongs. That's also why quick presses work: each card always knows where it's going.

## Dragging

The top card follows your pointer exactly, and leans a little. Let go, and one of two things happens:

- You pulled it a quarter of its width, or flicked it: it flies off that way.
- You didn't: it slides back.

Either way it flies, it goes to the back. On a phone, a swipe up or down still scrolls the page.

## State Flow Diagram

```
              press and move
  ┌───────┐ ───────────────────► ┌──────────┐
  │ still │                      │ dragging │
  └───────┘ ◄─────────────────── └──────────┘
    │   ▲     let go too soon         │
    │   │                             │ let go far enough,
    │   │ 0.6 seconds                 │ or with a flick
    │   │                             ▼
    │   │                        ┌──────────┐
    │   └─────────────────────── │  flying  │
    └──────────────────────────► └──────────┘
            Previous or Next
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `cards` | `DeckCard[]` | Needed | The cards, top one first, as `{ title, content, image }`. Only the title is needed. |
| `label` | `string` | `'Cards'` | What the cards are, for screen readers. |

## Coming From the Old Version

| Before | Now |
|--------|-----|
| Swipe left, right, up or down | Left or right only, so a finger can always scroll the page. |
| Arrow keys, once you'd found the top card with Tab | Previous and Next buttons. |
| `title` could be left out | Every card needs one, as it's what screen readers say. |
| `cardWidth`, `cardHeight` | Gone. Change `--width` and `aspect-ratio` in the styles. |
| `cardGap` | Gone. The other cards peek out underneath now, so a card can be as wide as a phone. |
| `swipeThreshold` | Gone. It's a quarter of the card's width, or a flick. |
| `rollDuration`, `enterDuration` | Gone. It's the `600` in `fly`, in milliseconds. |
| `enable3D` | Gone. For a flat flight, take `rotateY` out of `fly`. |
| `--motion-flip-card-bg`, `--motion-flip-card-bg-2` | Gone. Change `background` on `li` in the styles. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| There are no cards | It leaves an empty space. |
| There's one card | It stays put, and there are no buttons. |
| Someone presses Next very quickly | Every press counts. |
| Someone swipes up or down on the deck | The page scrolls as usual. |
| Someone prefers less motion | Cards change places straight away. They still follow a drag. |
| There's no JavaScript | All the cards are laid out in rows. |
| A card has no picture | The words sit on a dark background. |
| A picture isn't 3:4 | It's cropped to fit. |
| There are a lot of words | They cover more of the picture, and then all the cards get taller to make room. A line or two looks best. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/CardStackMotionFlip.svelte   # the component
src/lib/components/CardStackMotionFlip.md       # this guide
src/lib/components/CardStackMotionFlip.test.ts  # unit tests
tests/cardstackmotionflip.spec.ts               # tests in real browsers
src/routes/cardstackmotionflip/+page.svelte     # the demo page
```
