# ExplainerCanvas

## What Does It Do? (Plain English)

**A board of cards joined by threads, for explaining an idea. People open a card to read it, then follow a thread to the next one.**

Use it when the way things connect matters as much as the things themselves. If your points come one after another, a Timeline is easier to read. To let people make their own chart, use FlowChart.

**Think of it like:** a detective's wall. Photographs, thread, and somebody pointing at the goose.

## How It Works (Pseudo-Code)

```
put each card on the board, at its own x and y
draw a thread between each pair of cards that are linked

when somebody opens a card:
  shut the one that was open
  light up its threads
  slide the board until the whole card is in view

when they press one of its links:
  open that card instead, and put the keyboard on it

when there isn't much room:
  forget the board, and show the cards as a list
```

## The Core Concept: The Browser Does Most of It

- **Each card is a `<details>`.** The browser opens and closes it, tells screen readers which it is, and lets you use Enter and Space.
- **The cards share a `name`,** so opening one closes the last.
- **The board is a box that scrolls.** Fingers, trackpads and scroll bars work already. The script only adds dragging with a mouse.
- **The links are real links.** Following a link to something inside a closed card opens it, so the board works with no JavaScript at all.

## Drawing the Cards

A card needs an `id`, a `title`, an `x` and a `y`. Add anything else you like, and use it when you draw what's inside:

```svelte
<script lang="ts">
  import ExplainerCanvas from '#lib/components/ExplainerCanvas.svelte';

  const cards = [
    { id: 'pond', title: 'The pond', photo: '/pond.webp', x: 0, y: 0, links: ['door'], words: 'Where it began.' },
    { id: 'door', title: 'The door', photo: '/door.webp', x: 300, y: 60, words: 'Left open.' }
  ];
</script>

<ExplainerCanvas {cards} label="How the goose got in">
  {#snippet cover(card)}
    <img src={card.photo} alt="" width="196" height="130" />
    {card.title}
  {/snippet}
  {#snippet children(card)}
    <p>{card.words}</p>
  {/snippet}
</ExplainerCanvas>
```

`cover` is what shows before a card is opened. Leave it out and you get the title. Don't put a link or a button in it, as the whole cover is a button already. Inside the card, anything goes.

**Give pictures a height.** Otherwise the cards change size as they load.

## Placing the Cards

`x` and `y` are pixels from the top left. A card is 220 wide, so 280 between columns leaves room to see the threads. Cards can be any distance apart, and the board grows to fit.

If the board is wider than its space, add `seeAll`, so people see everything first and not half a card. It suits up to about four columns. With more, the titles get too small to read.

On a phone it's a list, in the order you wrote the cards. Put the one to start with first.

## Colours and Size

Set these on anything around the board:

```css
.my-page {
  --explainer-board: #10151f;
  --explainer-card: #fbf7ee;
  --explainer-text: #10151f;
  --explainer-thread: #d9b45b;
  --explainer-height: 38rem;
}
```

Without them, it's paper by day and ink by night. It follows `data-theme="light"` or `data-theme="dark"` if your page uses them, and the computer's setting if not.

## Coming From the Old Version

It was 17 files and six packages. Now it's one file and none.

| Before | Now |
|---|---|
| `data={{ cards }}` | `cards={cards}` |
| `position: { x, y }` | `x` and `y` |
| `content: [{ type: 'markdown', … }]` | Draw it yourself, in the `children` snippet |
| `summary` | The `cover` snippet |
| `children` on a card, for a board inside a board | Link to another page from inside the card |
| `src`, `loader` | Load the cards in your page's `load` function |
| Zooming in and out | One button, "See it all" |
| Search | The browser's own. In newer browsers it opens the card it finds something in |
| `lineStyle`, `background` | Set the colours. The file is short, so change anything else there |
| `defaultCardId` | Gone. Put that card first |
| `onCardClick` and the other callbacks | Gone |
| Moving the cards about | That's FlowChart |

## State Flow Diagram

```
              press it, or follow a link to it
 all closed ───────────────────────────────────► one open ──┐
     ▲                                             │   ▲    │ follow a link:
     └──────────────── press it again ─────────────┘   └────┘ the next one opens

               "See it all"
 full size ───────────────────► the whole board
     ▲                                │
     └── the same button, or a card ──┘
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `cards` | `ExplainerCard[]` | — | Each has an `id`, a `title`, an `x` and a `y`. `links` holds the ids of the cards it leads to. |
| `children` | `Snippet<[card]>` | — | What's inside an open card. |
| `cover` | `Snippet<[card]>` | the title | What shows before a card is opened. |
| `seeAll` | `boolean` | `false` | Starts with the whole board in view. Opening a card goes in to full size. |
| `label` | `string` | `'Board'` | What the board is about, for screen readers. |

## Edge Cases

| Situation | What happens |
|---|---|
| A link to a card that isn't there | It's left out. |
| Two cards link to each other | They share one thread, and each has a link to the other. |
| An open card is taller than the board | You see as much as fits, and scroll for the rest. |
| An open card covers another | Close it, or follow a link. The keyboard can still reach the one underneath. |
| No cards | An empty board. |
| Two boards on one page | Each keeps to itself. |
| Less than 40rem of room | It's a list. It goes by the room the board has, not the size of the window. |
| No JavaScript | Cards open, links work and the threads are there. The board starts at full size. Dragging needs JavaScript, and so does "See it all", which stays hidden. |
| An older browser that doesn't know about sharing a `name` (before about 2024) | Several cards can be open at once. |
| Less motion | The board jumps to a card instead of sliding. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/ExplainerCanvas.svelte       the component
src/lib/components/ExplainerCanvas.md           this guide
src/lib/components/ExplainerCanvas.test.ts      quick tests
src/routes/explainercanvas/+page.svelte         the demo
tests/explainercanvas.spec.ts                   tests in real browsers
```
