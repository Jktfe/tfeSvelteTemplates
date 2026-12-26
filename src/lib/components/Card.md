# Card

## What Does It Do? (Plain English)

It's a box for a picture, a heading, some words and some buttons. If the heading is a link, you can press the whole card.

**You may not need it.** For a plain box with nothing to press, this is all it takes:

```css
.box {
	padding: 1rem;
	border: 1px solid #ccc;
	border-radius: 0.75rem;
	background: white;
	color: #222;
}
```

**What Card adds** is the part that's easy to get wrong: a card you can press anywhere, with buttons inside that still work.

**Or did you want one of these?**

- **ExpandingCard:** opens up to tell you more, without leaving the page.
- **FlipCard:** has a back as well as a front.
- **MagicCard:** a glow that follows the pointer.
- **HoloCard:** one thing to show off, that tilts and shines.

**Think of it like:** an advert in a shop window. One headline, a few words, and a number to tear off.

## How It Works (Pseudo-Code)

```
draw a box, with the picture at the top, then the words, then the buttons
push the buttons to the bottom

if there's a link in the heading:
  give it an invisible box, as big as the whole card
  put the buttons and any other links above that box
```

There's no script. The browser does the pressing.

## The Heading Is Yours

Write it yourself, at whatever level suits your page: `<h2>`, `<h3>` or another. Put the link **inside** the heading, and not round the card.

```svelte
<script lang="ts">
	import Card from '#lib/components/Card.svelte';
</script>

<Card>
	{#snippet picture()}<img src="/dash.jpg" alt="A tortoise, slightly blurred" />{/snippet}

	<h3><a href="/tortoise">Lost: one tortoise</a></h3>
	<p>Last seen on Tuesday, going fast.</p>

	{#snippet buttons()}<button>I’ve seen it</button>{/snippet}
</Card>
```

**Why not wrap the card in a link?** A screen reader would read out every word of it as the link's name. And a button inside a link isn't allowed, so nobody could be sure which one they'd pressed.

**No link in the heading?** Then it's only a box. There's no hand pointer, and nothing happens when you point at it.

## A Row of Cards

Put them in a grid. They're all as tall as the tallest, and their buttons line up at the bottom.

```css
.cards {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
	gap: 1rem;
}
```

If they're in a list, give each `<li>` a `display: grid` too, so the card fills it.

## Colours

It takes them from the words around it, so it works in light and in dark. To choose the background, set `--card-paper` on something outside the card, and a `color` that shows up on it:

```css
.cards {
	--card-paper: #fffdf5;
	color: #26231c;
}
```

The headings, words and pictures inside are yours, and any style you give them wins over the card's.

## State Flow Diagram

```
 the heading has a link                 it doesn't
          │                                  │
          ▼                                  ▼
 press a button ──► the button works    it's only a box
 press anywhere else ──► the link opens
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `children` | `Snippet` | — | Your heading and words. |
| `picture` | `Snippet` | none | An `<img>`, `<picture>` or `<svg>`, for the top. It's cropped to 3 by 2. For another shape, set `aspect-ratio` on it. |
| `buttons` | `Snippet` | none | Buttons for the bottom. |
| `--card-paper` | CSS colour | a faint tint | The background. |

## Edge Cases

| Situation | What happens |
|---|---|
| Selecting words with a mouse | You can't, on a card with a link, as the link lies over them. If people will want to, give those words `position: relative; z-index: 1`. Pressing them won't open the card then. |
| A link in the words | It works by itself. |
| Two links in the heading | The last one gets the card. Use one. |
| The link is in something with `position: relative`, inside the card | It only stretches over that. |
| A menu that drops out of a card | It goes under the next card, whatever its `z-index`. That's because nothing in a card can cover your page's header. Give the menu a `popover`, as Combobox does, and it goes over everything. |
| A very long word | It breaks, so the card never gets wider. |
| No JavaScript | It all works, except any buttons that need your script. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/Card.svelte     the component
src/lib/components/Card.md         this guide
src/lib/components/Card.test.ts    quick tests
src/routes/card/+page.svelte       the demo
tests/card.spec.ts                 tests in real browsers
```
