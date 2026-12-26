# ShuffleGrid

## What Does It Do? (Plain English)

It shows a grid of cards with a row of buttons above it. Press "Gloves", and only the gloves stay. They glide to their new places, so you can see where each one went.

You don't make the buttons. They come from the tags on your cards.

Use it for a gallery, a team page, or a lost property office. It's best with up to about a hundred cards. For thousands, use a search box.

It used to be called FilterGrid.

## How It Works (Pseudo-Code)

```
buttons = "All", then every different tag, in the order they first appear

when a button is pressed:
  chosen  = its tag
  showing = the cards with that tag, or every card for "All"

  cards that no longer match:  go at once
  cards that still match:      glide from the old place to the new one
  cards that have come back:   fade in
```

## The Core Concept: Tags Do Everything

```svelte
{ id: 'tortoise', title: 'A tortoise', text: 'Handed in twice.', tags: ['Alive', 'Nobody’s asked'] }
```

An item can have several tags, and it turns up under each one. Add a tag nobody has used before, and it gets a button. Take the last one away, and its button goes too. So there's never a button that finds nothing.

## Why Cards Leave at Once

Svelte can fade a card out while the others glide. It looks lovely, until somebody presses a second button halfway through. A card that's called back while it's leaving jumps across the page, and then jumps again when it lands.

So cards that don't match simply go. The rest glide and fade in, and you can press as quickly as you like.

## Drawing Your Own Cards

Pass a snippet called `card`. It's given the item, with anything extra that you put on it.

```svelte
<ShuffleGrid items={paint} label="Paint colours">
	{#snippet card(pot)}
		<span class="paint" style:background={pot.colour}></span>
		<strong>{pot.title}</strong>
	{/snippet}
</ShuffleGrid>
```

ShuffleGrid still draws the box round it. If the item has an `href`, the whole card is a link, so keep buttons and other links out of your snippet.

To make every card wider, such as for photographs, set `--shuffle-grid-card` on anything round the grid. It's how narrow a card may get, and starts at `11rem`.

## State Flow Diagram

```
             press "Gloves"
┌───────────┐ ─────────────► ┌───────────┐
│ All       │                │ Gloves    │
│ 10 of 10  │ ◄───────────── │ 3 of 10   │
└───────────┘  press "All"   └───────────┘

Press any other button to go straight to it, even while cards are moving.
```

## Props Reference

| Prop | Type | Default | What it does |
|------|------|---------|--------------|
| `items` | `ShuffleGridItem[]` | required | The cards. |
| `label` | `string` | required | What the cards are. Screen readers say it. |
| `filter` | `string` | `''` | The tag that's chosen, or `''` for everything. Use `bind:filter` to read or change it. |
| `all` | `string` | `'All'` | The words on the button that shows everything. |
| `card` | `Snippet<[item]>` | none | Draws the inside of each card your way. |

Each item can have:

| Part | Type | What it does |
|------|------|--------------|
| `id` | `string` | Required, and different for each one. |
| `title` | `string` | Required. The name on the card. |
| `text` | `string` | A line or two underneath. |
| `icon` | `string` | An emoji, shown large. |
| `image` | `string` | The address of a picture, shown across the top. |
| `href` | `string` | Makes the card a link. |
| `tags` | `string[]` | Which buttons it belongs to. |

## Coming From GsapFlipGrid

ShuffleGrid does the filtering part of GsapFlipGrid, without GSAP.

| GsapFlipGrid | ShuffleGrid |
|--------------|------------|
| `filters`, plus a `filter` on each item | `tags` on each item. The buttons make themselves. |
| `description`, `meta`, `category` | `text`, or draw your own with `card`. |
| `initialFilter` | `filter` |
| `title`, `eyebrow` | Write your own heading above it. |
| Pressing a card made it bigger, even if it had an `href` | A card with an `href` is a link. |
| Compact and A–Z buttons | Not here. Sort `items` yourself, and the cards glide to the new order. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| No item has a tag | There are no buttons, only the cards. |
| An item has no tags | It shows under "All". |
| A tag is empty, such as `''` | It's ignored. |
| `filter` is a tag that doesn't exist | Everything shows. |
| The page starts with a `filter` | Only those cards show, with no animation. |
| The items change, or change order | The cards glide to their new places. |
| Someone presses several buttons quickly | Each card carries on from wherever it's got to. |
| One card is far taller than the rest | If someone presses quickly, a card may look stretched for a moment as it moves. It always lands properly. |
| Someone has asked for less motion | Cards change places at once. |
| JavaScript is off | The cards all show, or the ones you started with. The buttons do nothing. |

Screen readers hear "3 of 10" after each press, and the keyboard stays on the button.

## Dependencies

None. The gliding and fading come with Svelte.

## File Structure

```
src/lib/components/ShuffleGrid.svelte     the component
src/lib/components/ShuffleGrid.md         this guide
src/lib/components/ShuffleGrid.test.ts    unit tests
src/routes/shufflegrid/+page.svelte       the demo
tests/shufflegrid.spec.ts                 browser tests
```
