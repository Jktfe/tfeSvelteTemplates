# ExpandingCard — Technical Logic Explainer

## What Does It Do? (Plain English)

ExpandingCard is a card that unfolds like a leaflet. The front has a picture, a title and a few words. Click it, and a second page swings open with the rest of the story. Click again, and it folds away.

It opens to the side when there's room, and downwards when there isn't. It suits team profiles, places to visit, features of a product: anything where a glance is enough for most people, and some will want more.

## How It Works (Pseudo-Code)

```
<details>                    the card
  <summary>                  the front: picture, title, a few words
  everything else            the page that unfolds

when the front is clicked:
  the browser opens or closes <details>
  CSS animates the second page

if the card's space is at least 38rem wide:
  the second page goes beside the front
otherwise:
  it goes underneath
```

There's no click handler in the component. The browser does the opening and closing.

## The Core Concept: Use the Element That Already Does It

HTML has an element for "click this to see more": `<details>`. Using it means you get all of this for free:

- **Keyboard:** Tab reaches the card, and Enter or Space opens it.
- **Screen readers** read the title and the short text, then say whether the card is open or closed.
- **Searching:** in some browsers, finding a word on the page opens the card that contains it.

The front never changes size. The second page simply takes up more or less room next to it, which is why the animation is smooth.

## Which Way It Opens

A card in a wide page and a card in a sidebar need different layouts, even on the same screen. So the card asks how wide its own space is, not how wide the window is:

```css
.space {
	container-type: inline-size;
}

@container (min-width: 38rem) {
	.tfe-expanding-card {
		display: flex; /* side by side */
	}
}
```

## CSS Animation Strategy

`::details-content` is the browser's own box around everything after the `<summary>`. The card animates that box from nothing to full size:

```css
.tfe-expanding-card::details-content {
	width: 0;
	transition: width 400ms;
}

.tfe-expanding-card[open]::details-content {
	width: 20rem;
}
```

At the same time, the page inside turns on its edge like a door, which makes it look as if it's unfolding.

For people who prefer less motion, the card opens and closes at once.

## State Flow Diagram

```
            click, Enter or Space
   ┌────────┐ ──────────────────► ┌────────┐
   │ closed │                     │  open  │
   └────────┘ ◄────────────────── └────────┘
            click, Enter or Space

   Changing "open" from your own code does the same.
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `imageSrc` | `string` | Required | The picture on the front. |
| `heading` | `string` | Required | The card's title. |
| `compactText` | `string` | Required | A few words for the front of the card. |
| `expandedText` | `string` | Required | The rest of the story, on the page that unfolds. |
| `imageAlt` | `string` | `''` | What the picture shows. Leave it out if the picture is only decoration. |
| `bgColor` | `string` | `'#ecfccb'` | Any CSS colour. |
| `open` | `boolean` | `false` | Whether the card is open. Use `bind:open` to follow or change it. |

## Theming

The card follows `data-theme="light"` or `data-theme="dark"` on the page or a section around it. If neither is set, it follows the system. In dark mode, the card becomes a deep shade of your `bgColor`.

In light mode the words are dark, so choose a pale `bgColor`.

See the [theming guide](https://github.com/Jktfe/tfeSvelteTemplates/blob/main/docs/THEMING.md).

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| The text is taller than the front | The card grows to fit when it opens. The front stays the same size. |
| Several cards in one row | They shrink to share it. |
| The card is narrower than 18rem | The front shrinks to fit. |
| The title has a very long word | The word wraps. |
| The picture is any shape | It's cropped to fill the space at the top. |
| Saved data has a Tailwind class name, such as `bg-lime-100`, as its colour | The common pale ones still work. |
| An older browser | The card opens downwards, without the animation. |

## Dependencies

None beyond Svelte 5. The component works with or without Tailwind.

## File Structure

```
src/lib/components/ExpandingCard.svelte      # the component
src/lib/components/ExpandingCard.md          # this guide
src/lib/components/ExpandingCard.test.ts     # unit tests
tests/expanding-card.spec.ts                 # tests in real browsers
src/lib/server/expandingCards.ts             # loads the demo's cards
src/routes/expandingcard/+page.svelte        # the demo page
```
