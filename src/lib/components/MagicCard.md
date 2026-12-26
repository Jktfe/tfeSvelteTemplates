# MagicCard — Technical Logic Explainer

## What Does It Do? (Plain English)

MagicCard is a card that catches the light. The light follows your pointer like a lamp, and shines brightest along the card's edge.

Put a few cards next to each other and they light up together, as if you're walking past them with one lamp.

## How It Works (Pseudo-Code)

```
when the pointer moves, or someone tabs to something, anywhere on the page:
  is that somewhere among the cards?
    yes:  each card draws the light there, even if that's outside the card
    no:   each card rests its light on its own top edge

the first time a card comes into view:
  slide the light across it once, then rest
```

## The Core Concept: One Lamp, Many Cards

There isn't really one lamp. Every card draws its own light, and works out for itself where it should be.

If the pointer is 10 pixels to the left of a card, that card draws its light 10 pixels outside its own left edge. You can't see the middle of it, but the glow still reaches in. The card on the other side does the same, so the two halves meet up.

That's why you don't need a special wrapper round the cards, and they don't need to know about each other. They only check whether the pointer is inside their parent, such as your grid, so they all start and stop together.

## Four Backgrounds in One

The card is a single `<div>` with four backgrounds, one on top of the other:

```css
background:
	radial-gradient(…, 30% of the colour, transparent) padding-box, /* 1. a soft glow */
	linear-gradient(surface, surface) padding-box, /*                  2. the card */
	radial-gradient(…, the full colour, transparent) border-box, /*    3. a bright light */
	edge border-box; /*                                                4. the plain edge */
```

`padding-box` stops at the inside of the border, and `border-box` goes right to the outside. The border itself is see-through. So the bright light is covered up everywhere apart from the edge.

## Making the Light Slide

A browser can't slide a gradient by itself, because it doesn't know that `--x` is a length. `@property` tells it, and then an ordinary `transition` works. In an older browser that doesn't know `@property`, the light jumps instead.

## State Flow Diagram

```
  comes into view          pointer or Tab is among them
  ┌───────────┐  passes  ┌─────────┐ ───────────► ┌───────────────┐
  │ no light  │ ───────► │ resting │              │ follows along │
  └───────────┘  once    └─────────┘ ◄─────────── └───────────────┘
                              it goes somewhere else
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `Snippet` | — | What goes in the card. |
| `color` | `string` | `'#f97316'` | The colour of the light. |
| `size` | `number` | `320` | How far the light reaches, in pixels. |
| `…rest` | `HTMLAttributes` | — | Anything else you'd put on a `<div>`, such as `class` or `id`. |

Set `--magic-card-surface` in your CSS to change the colour of the card behind the light.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `gradientColor` | `color` |
| `gradientSize` | `size` |
| `gradientOpacity` | Gone. Pick a paler `color` for a softer light. |
| `--magic-card-bg` | `--magic-card-surface` |
| `--magic-card-fg`, `--magic-card-border` | Gone. Set `color` or `border-radius` with your own `class`. |
| "Magic Card" when it's empty | `children` is required. |
| The card filled its parent's height | It's as tall as what's in it. In a grid, cards in a row still match. |

### If You Used SpecularSurface

MagicCard replaced it.

| Before | Now |
|--------|-----|
| `<SpecularSurface>` round your own card | `<MagicCard>` is the card. It brings its own background, border and padding. |
| `tint` | `color` |
| `size` | `size` |
| `intensity`, `angle` | Gone. Pick a paler `color` for a softer light. |
| `mode`, `disabled` | Gone. The light rests when nobody is pointing at the cards. |
| `--ss-bg` | `--magic-card-surface` |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| A touch screen | The light passes once and rests. It moves to your finger when you touch the cards. |
| Each card has a parent of its own, such as an `<li>` | They still work, but one at a time. Put them straight into the same parent to share the light. |
| The page scrolls while the pointer stays still | The light moves along with the cards, and catches up the next time the pointer moves. |
| Someone uses the Tab key | The light goes to the link or button they reach. |
| Someone prefers less motion | The light is already resting. It still follows the pointer, but doesn't slide. |
| JavaScript is turned off | The light rests on the top edge. |
| A page with lots of cards | Up to about 60 in one group is fine. Every card measures itself each time the pointer moves, so 200 would feel slow. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/MagicCard.svelte   # the component
src/lib/components/MagicCard.md       # this guide
src/lib/components/MagicCard.test.ts  # unit tests
tests/magiccard.spec.ts               # tests in real browsers
src/routes/magiccard/+page.svelte     # the demo page
```
