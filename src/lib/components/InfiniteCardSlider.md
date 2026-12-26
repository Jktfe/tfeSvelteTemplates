# InfiniteCardSlider

## What Does It Do? (Plain English)

InfiniteCardSlider shows a row of cards that never ends. Drag it, swipe it, press a card at the side or use the buttons. After the last card comes the first one again.

You decide what a card looks like. It works for postcards, records, products, or anything else that fits in a box.

## How It Works (Pseudo-Code)

```
turn = how many cards we've gone past

for each card:
    find its place in the endless row, near the front
    away = its place - turn
    CSS uses "away" to move, shrink, tilt and fade it

drag       → turn follows your finger
let go     → turn rounds to a whole card
buttons    → turn goes up or down by 1
```

## The Core Concept: Every Card Has Many Places

Imagine the row really did go on for ever. With 5 cards, the first card would stand in place 0, and again in 5, 10, 15 and -5. We only need to draw one of those: the one nearest the front.

```ts
const placeOf = (i: number) => i + Math.round((turn - i) / count) * count;
```

The place is also the card's key in `{#each}`. So when a card goes off one end, its key changes, and Svelte draws it afresh at the other end. It never has to fly back across the screen.

## CSS Animation Strategy

The script gives each card two numbers: `--away` (such as -1 or 2) and `--far` (the same, without the minus). CSS does the rest:

```css
transform: translateX(calc(var(--away) * 104%)) scale(calc(1 - var(--far) * 0.08)) rotate(calc(var(--away) * var(--card-tilt, 2deg)));
```

A CSS transition slides the cards when `turn` changes. It's switched off during a drag, so the cards keep up with your finger.

## A Hand of Cards

Add `fan`, and the cards spread out like a hand of playing cards:

```svelte
<InfiniteCardSlider items={hand} label="Your hand" fan>
	{#snippet children(card)}<article>{card.name}</article>{/snippet}
</InfiniteCardSlider>
```

Hold some real cards, and they all turn round one point: your thumb. CSS can do the same. Every card turns round a point four card-widths below its top, 9 degrees at a time:

```css
transform-origin: 50% calc(var(--wide) * 4);
transform: rotate(calc(var(--away) * 9deg));
```

That one turn moves a card sideways, leans it over and lowers it, all at once. When it slides, it follows a curve.

If you change the `4` or the `9deg`, change them in `grab()` as well, so that the front card stays under your finger. The `0.157` there is 9 degrees in radians.

Give your cards a solid background, or the ones behind will show through.

## State Flow Diagram

```
             drag
 resting ───────────► following your finger
   ▲                          │
   │   settles on a card      │ let go
   └──────────────────────────┘

 a quick flick goes up to two cards further
 press a side card, or Tab to a link on it → it comes to the front
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `items` | `T[]` | — | What's on the cards. Five or more look best. |
| `children` | `Snippet<[T, number]>` | — | How to draw one card. It gets the item and its number, starting from 0. |
| `label` | `string` | `'Cards'` | What the cards are, for screen readers. |
| `fan` | `boolean` | `false` | Holds the cards like a hand of playing cards, instead of in a row. |

Two CSS variables change the look. Set them on whatever the slider is inside:

| Variable | Default | Description |
|----------|---------|-------------|
| `--card-width` | `min(18rem, 72cqi)` | How wide each card is. In a fan, it starts at `min(12rem, 50cqi)`. |
| `--card-tilt` | `2deg` | How much the cards at the side lean. Use `0deg` to keep them straight. A fan ignores it. |

The row is as tall as the tallest card.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| Ready-made cards from `title`, `description`, `screenshot` | Gone. Draw your own in `children`. |
| `cardWidth` | `--card-width` in your CSS. |
| `ariaLabel` | `label` |
| `gap`, `maxVisible` | Gone. It shows as many as fit, up to three each side. |
| `initialIndex`, `onchange`, `class` | Gone. |
| Arrow, Home and End keys | Gone. Use the buttons, or Tab to a link on a card. |
| `wrappedOffset()` | Gone. |
| GSAP and `gsapMotion.ts` | Not needed any more. |

## Coming From the Old FanDeckCarousel

FanDeckCarousel is a hand of cards that stops at both ends now. If you'd like one that never ends, use this with `fan`.

| The old FanDeckCarousel | Here |
|-----------------|------|
| The fan | Add `fan`. You can drag and swipe it too. |
| `title`, `description`, `eyebrow`, `tone` | Draw your own cards in `children`. |
| The front card's words, again underneath | Gone. |
| `initialIndex` | Gone. It starts at the first card. |
| `class` | Gone. Put a class on whatever it's inside. |
| GSAP and `gsapMotion.ts` | Not needed. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| JavaScript is turned off | The cards sit in a row that people can scroll. |
| Someone prefers less motion | Cards change without sliding. |
| Cards have links or buttons on them | They work, even on the cards at the side. Dragging doesn't press them. |
| Someone uses a keyboard | The buttons move the row. Tab goes through the links, and brings each card to the front. |
| Someone swipes up or down | The page scrolls, and the cards stay put. |
| The page reads right to left | The next card is still on the right, and so is its button. |
| There's one card | It sits still, with no buttons. |
| There are three or four cards | It still goes round, but you can see cards arrive and leave. |
| There are two cards | You see one at a time. |
| The list gets shorter | It stays on a real card. |
| The front card changes | A card that goes round to the other end is drawn afresh, so anything typed into it is lost. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/InfiniteCardSlider.svelte    the component
src/lib/components/InfiniteCardSlider.md        this guide
src/lib/components/InfiniteCardSlider.test.ts   unit tests
src/routes/infinitecardslider/+page.svelte      the demo
tests/infinitecardslider.spec.ts                browser tests
```
