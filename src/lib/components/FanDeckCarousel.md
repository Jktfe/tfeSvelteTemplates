# FanDeckCarousel

## What Does It Do? (Plain English)

FanDeckCarousel is a hand of cards, held in a fan. One card is up: it stands straight, on top, and a little higher than the rest. Swing the hand round with a finger or a mouse to bring up a different one, or press any card you can see.

You can draw a picture on each card too.

## How It Works (Pseudo-Code)

```
put all the cards in the same place
for each card:
  count how many places it is from the one that's up
  turn it by 9 degrees for each place

when somebody pulls the hand sideways:
  turn all the cards together, to follow their finger
when they let go:
  bring up whichever card is nearest the top
```

## The Core Concept: One Turning Point

Hold some cards, and look at your hand. The cards fan out, but at the bottom, they all meet. Every card turns round that same point.

CSS lets you say where something turns. This puts the point well below the card:

```css
transform-origin: 50% 170%;
```

Now each card only needs an angle. The one that's up is at 0 degrees. Its neighbours are at 9 and -9, then 18 and -18. They spread out, drop lower and lean over, all from that one number.

## One Number Turns the Whole Hand

`turn` says which way the hand is facing, counted in cards. At 3, card 3 is up. At 3.5, it's halfway to the next one.

```js
turn = index + pulled;
```

`index` is the card they chose. `pulled` is how far their finger has moved the hand since then. When they let go, `pulled` goes back to 0, and `index` moves to the nearest card. A CSS transition covers the gap, so the hand swings into place, and there's no animation code to look after.

## Which Card Goes on Top?

In a real hand, each card covers the one before it. Here, the card that's up covers its neighbours on *both* sides, and they cover theirs. So the further a card is from the top, the lower it sits in the pile.

That's why the number is in both top corners. On the left of the hand, you see the left corners. On the right, you see the right ones.

## State Flow Diagram

```
             pull sideways                 let go
  ┌───────┐ ───────────────► ┌──────────┐ ─────────► ┌──────────┐
  │ still │                  │ swinging │            │ settling │
  └───────┘ ◄──┐             └──────────┘ ◄───────── └──────────┘
      │        │                            grab it        │
      │        └───────────────────────────────────────────┘
      │                        after half a second         ▲
      │                                                    │
      └────────────────────────────────────────────────────┘
        press a card, press a button, or change the index
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `cards` | `{ title: string; text?: string; corner?: string }[]` | Needed | The cards. `corner` is what's printed in the corners. Without it, that's the card's number. |
| `picture` | `Snippet<[card]>` | None | Draws a picture on each card, if you'd like one. |
| `index` | `number` | `0` | Which card is up, counting from 0. Use `bind:index` to read it, or to swing the hand yourself. |
| `label` | `string` | `'Cards'` | What the cards are, for screen readers. |

## Drawing on the Cards

`picture` gets the card, so you can keep anything you like on it:

```svelte
<FanDeckCarousel cards={[{ title: 'The Key', photo: '/key.jpg' }, …]}>
  {#snippet picture(card)}
    <img src={card.photo} alt="" />
  {/snippet}
</FanDeckCarousel>
```

The picture is as wide as three quarters of the card, so ask for `width: 100%` in your own styles.

The colours and the size are at the top of the styles: `--paper`, `--ink` and `--width`.

## Coming From the Old Version

| Before | Now |
|--------|-----|
| `items` | `cards` |
| `description` | `text` |
| `eyebrow` | `corner`. Keep it very short. |
| `tone` | Gone. Change `--paper` and `--ink`, or draw something in `picture`. |
| `initialIndex` | `index` |
| `class` | Gone. Put a class on whatever it's inside. |
| Four sample cards, if you gave it none | Gone. It leaves an empty space. |
| The words again, underneath | Gone. They're on the card. |
| It went round from the last card to the first | It stops at both ends, like a real hand. For one that never ends, use InfiniteCardSlider. |
| `deckTransform()`, `normalizeIndex()` | Gone. |
| GSAP and `gsapMotion.ts` | Not needed any more. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Somebody lets go, but the page never hears about it, as when a right-click menu opens | It lets go the next time the mouse moves. |
| There are no cards | It leaves an empty space, with no buttons. |
| There's only one | It stands up by itself, with no buttons. |
| There are a lot of cards | The ones at the ends swing down out of sight. Five to nine look best. |
| One card has a lot of words | All the cards grow to match, so the hand stays even. |
| Somebody swipes up or down on a phone | The page scrolls as usual. To swing the cards, they start sideways. |
| Somebody lets go outside the hand | It still lets go. |
| Somebody uses a screen reader | They hear every card in order, and the buttons say which one is up. |
| Somebody prefers less motion | The cards change places without swinging. |
| There's no JavaScript | The cards are laid out side by side, so you can read them all. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/FanDeckCarousel.svelte   # the component
src/lib/components/FanDeckCarousel.md       # this guide
src/lib/components/FanDeckCarousel.test.ts  # unit tests
tests/fandeck.spec.ts                       # tests in real browsers
src/routes/fandeckcarousel/+page.svelte     # the demo page
```
