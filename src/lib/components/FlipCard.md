# FlipCard — Technical Logic Explainer

## What Does It Do? (Plain English)

FlipCard is a card with two sides. Press anywhere on it, and it turns over.

It suits flash cards, quiz answers, postcards, or a short "tell me more" behind a picture.

## How It Works (Pseudo-Code)

```
put both sides in the same place, back to back

when the card is pressed:
  if they pressed a link or a control of yours, leave it alone
  otherwise turn the card over

while a side faces away:
  hide it from sight, from Tab, and from screen readers
```

## The Core Concept: Two Sides, Back to Back

The back starts off already turned round. Then only the card moves, and both sides go with it:

```css
.back,
.flipped .tfe-flip-card-inside {
	transform: rotateY(180deg);
}
```

Three more pieces of CSS make it look solid:

- **`perspective`** says how far away you are. Without it, the card would only look squashed as it turned.
- **`transform-style: preserve-3d`** keeps the sides in 3D space, instead of flattening them into one picture.
- **`backface-visibility: hidden`** stops you seeing a side from behind.

We've watched the turn in Chromium, but not in real Safari yet. The browser we test Safari with can't draw 3D.

## Hiding the Far Side Properly

`backface-visibility` only hides a side from your eyes. Tab would still reach its links, and a screen reader would read out the answer to the riddle. So the far side is also `visibility: hidden`.

`visibility` is in the `transition` too. While it runs, the browser keeps both sides visible, so nothing vanishes halfway through the turn.

## Pressing Anywhere, and the Button in the Corner

Pressing the card is easy with a mouse or a finger, but Tab can't reach a plain card. The button in the corner can be reached by everyone, and shows that there's another side. It stays still while the card turns, so you can press it again to go back.

Your own links and buttons work as usual, on either side.

## State Flow Diagram

```
                  press it, or flipped = true
  front showing ───────────────────────────────► back showing
        ▲                                             │
        └─────────────────────────────────────────────┘
                  press it, or flipped = false
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `front`, `back` | `Snippet` | — | What's on each side. |
| `flipped` | `boolean` | `false` | Whether the back is showing. Use `bind:flipped` to turn it over yourself. |
| `label` | `string` | `'Turn over'` | What screen readers call the button in the corner. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| The sides are different sizes | The card is as big as the bigger one, and the smaller one stretches to match. |
| Someone presses a link or a button on it | That works, and the card stays put. |
| Someone selects the words | It stays put, so they can copy them. |
| It's pressed halfway through a turn | It turns back from where it is. |
| Someone prefers less motion | It changes sides straight away, without turning. |
| JavaScript is turned off | Both sides show, one under the other. |
| Your code turns it while a link on it has focus | Focus is lost, because that side is now hidden. Move focus yourself. The corner button doesn't have this problem. |
| Your words reach the bottom right corner | The button covers them. Leave about `3.5rem` of padding there. |
| There are several on a page | Give each its own `label`, so screen readers can tell the buttons apart. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/FlipCard.svelte                  # the component
src/lib/components/FlipCard.md                      # this guide
src/lib/components/FlipCard.test.ts                 # tests for what a press does
src/lib/components/FlipCardTestHarness.test.svelte  # a card for those tests
tests/flipcard.spec.ts                              # tests in real browsers
src/routes/flipcard/+page.svelte                    # the demo page
```
