# Kanban

## What Does It Do? (Plain English)

It's a board of cards in columns, for things like "to do, doing, done". Every card has a small Move button. Press it, and you can send the card up, down, or to any other column by name.

**Think of it like:** sticky notes on a wall, where each note knows the way to the other columns.

There are three ways to move a card, and they all do the same thing:

- **Press Move,** then a button. This works with a thumb, a mouse or a keyboard.
- **Use the arrow keys** while the keyboard is on Move. The card goes straight away.
- **Drag it** with a mouse. A line shows where it will land.

## How It Works (Pseudo-Code)

```
when somebody presses a button or an arrow key, or drops a card:
  is the other column full?          say so, and stop
  is it already as far as it can go? stop
  remember where every card is on the screen
  take the card out, and put it in its new place
  call onChange
  bring the card into view, with the keyboard still on it
  slide every card from where it was to where it is now
```

## Why Cards Glide

If a card just appeared somewhere else, you'd have to hunt for it. So the board notes where each card was, lets the browser put them all in their new places, and then slides each one from the old spot to the new one. The trick is often called FLIP: first, last, invert, play.

Each slide starts from where the card is *on the screen*, even if it's still gliding from the move before. That's why two quick moves don't make it jump.

## Limits

Give a column a `limit` and its heading says "1 of 2". Once it's full, the button that leads to it says "Burning (full)" and is switched off, and it won't take a dragged card either. Cards inside can still move about, or leave.

If you start with more cards than the limit, they all stay. No more can come in until there's room.

## Saving the Board

`onChange` runs once for each move, with the whole new board:

```svelte
<Kanban bind:columns={week} onChange={(board) => localStorage.setItem('week', JSON.stringify(board))}>
  {#snippet card(item)}{item.title}{/snippet}
</Kanban>
```

## Colours

It follows the page's light or dark theme. To use your own colours, set any of these on something around the board: `--ink`, `--quiet` (counts and Move), `--column`, `--paper` (cards) and `--line` (edges). The landing line and the keyboard's outline use the colour of the words, so they always show.

## Coming From the Old Version

| Before | Now |
|---|---|
| Space to pick up, arrows, Space to drop | Arrow keys on the Move button move the card straight away |
| `wipLimit` | `limit` |
| `getId` | Gone. Every card already needs its own `id` |
| `--kb-bg`, `--kb-card-bg`, `--kb-text` | `--column`, `--paper`, `--ink` |
| `--kb-accent` | Gone. The outline uses the colour of the words |

## State Flow Diagram

```
          Move, or an arrow key             mouse
                  │                           │
                  │                       dragging ── let go elsewhere ──► nothing changes
                  │                           │
                  └────────────┬──────── drop on a column
                               ▼
                      is there room for it?
                        │             │
                       no            yes
                        │             │
              "Burning is full"   the card moves ──► onChange ──► cards glide
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `columns` | `KanbanColumn[]` | — | The board, from left to right. Use `bind:columns` to hear about moves. |
| `card` | `Snippet` | — | What goes on a card. It's given the card and its column. |
| `onChange` | `(columns) => void` | — | Runs once after each move, with the new board. |
| `label` | `string` | `'Board'` | What the board is, for screen readers. |

A column is `{ id, title, cards, limit? }`. A card can hold anything you like, as long as it has an `id`.

## Edge Cases

| Situation | What happens |
|---|---|
| A card is at the top or bottom | That button looks switched off, but the keyboard keeps its place on it. |
| The new column is off the screen | The board scrolls to the card. |
| The new column is shorter | The card goes to the bottom of it. |
| A column is empty | It says "Nothing here", and still takes cards. |
| A card has a link or a box to type in | They work as usual. Arrow keys and spaces go to the box, and dragging in it selects words. |
| The page reads right to left | The left and right arrows swap, so cards go the way you point. |
| Somebody prefers less motion | Cards are just there, without the glide. |
| `onChange` takes the card away | It just goes, and the keyboard moves to the board. Handy for a bin that empties itself. |
| Two cards have the same `id` | Svelte stops with an error. Each needs its own, across the whole board. |
| Dragging with a finger | There's nothing special for it. Use Move, which takes two taps. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/Kanban.svelte       the component
src/lib/components/Kanban.md           this guide
src/lib/components/Kanban.test.ts      quick tests
src/routes/kanban/+page.svelte         the demo
src/lib/components/KanbanTestHarness.test.svelte   a board for the quick tests
tests/kanban.spec.ts                   tests in real browsers
```
