# MagnetGrid

## What Does It Do? (Plain English)

It's a crowd of small things that gathers round your pointer, or gets out of its way. You get dots unless you put something else in the tiles, such as moths.

**It's only decoration.** Nobody can press what's in the tiles, reach it with the keyboard, or hear it from a screen reader. Things that run away from you shouldn't be things you need to press. So keep links and buttons outside it.

**Which one do you need?**

- **MagnetGrid:** a whole crowd, behind a heading or on a quiet page such as "page not found".
- **Tiptoe:** words that notice the pointer.
- **MagneticButton:** one button that leans towards it.
- **RippleGrid:** a wave of light when somebody taps.

**Think of it like:** a sheepdog in a field. The sheep nearest the dog move most, and the ones at the far hedge carry on eating.

## How It Works (Pseudo-Code)

```
when the pointer moves, anywhere on the page:
  work out where it is, counted in tiles from the grid's corner
  if it's nowhere near the grid, forget it

for each tile within reach of the pointer:
  lean a lot if it's close, and hardly at all at the edge
  towards the pointer, or away from it if you chose repel

when the pointer leaves the window, or a finger lifts or starts to scroll:
  everybody goes back to their place
```

## Everything Is Counted in Tiles

A reach of `3` means three tiles, however big a tile turns out to be. The grid fills the width it's given, and the tiles share that out, so it looks the same on a phone and on a big screen, only smaller.

**The size of what's inside follows along.** In a tile, `1em` is a bit over half the tile. A letter or a symbol fits by itself. For a picture or an SVG, set its width in `em`.

**In a taller space, it sits at the top.** Add more `rows` to fill it.

**On a phone, twelve across is tiny.** Use two grids, and let CSS show the one that suits:

```svelte
<script lang="ts">
	import MagnetGrid from '#lib/components/MagnetGrid.svelte';
</script>

<div class="wide"><MagnetGrid cols={16} /></div>
<div class="narrow"><MagnetGrid cols={6} /></div>

<style>
	.narrow {
		display: none;
	}

	@media (max-width: 40rem) {
		.wide {
			display: none;
		}

		.narrow {
			display: block;
		}
	}
</style>
```

You could change `cols` in your script instead, but the page would jump as it wakes up. The server can't tell how wide the screen is.

## Nobody Jumps Over the Pointer

**Gathering tiles** close up to two thirds of the gap, and never all of it. So they bunch up around the pointer, but stay in order.

**Tiles that back away** are pushed by up to a third of the reach. The one right under the pointer stays where it is. Without that, it would jump from one side to the other each time you crossed its middle.

## Putting It Behind Something

Let the grid and your words share one space, and give the words `position: relative`. **Without that, the tiles are drawn over them.**

```svelte
<script lang="ts">
	import MagnetGrid from '#lib/components/MagnetGrid.svelte';
</script>

<section>
	<MagnetGrid cols={16} rows={7} repel />
	<h1>This page has wandered off</h1>
</section>

<style>
	section {
		display: grid;
	}

	section > :global(*) {
		grid-area: 1 / 1;
	}

	h1 {
		position: relative;
		place-self: center;
		padding: 1rem;
		background: white;
		color: black;
	}
</style>
```

The tiles still notice the pointer when it's over the words, because the grid listens to the whole window, and hears it first. It only listens, so it can't get in the way of anything else on your page.

**Words are hard to read over a crowd.** Put them on a plain background, as here.

## Coming From the Old Version

| Before | Now |
|---|---|
| `policy="repel"` | `repel` |
| `policy="attract"` | Leave `repel` out |
| `radius={140}`, in pixels | `reach={3}`, in tiles |
| `strength` | It follows `reach` |
| `cellSize`, `gap` | The tiles share the width. Put it in a narrower box for smaller ones, or use more `cols` |
| `class` | Style the box you put it in |
| It scrolled sideways on a phone | It always fits |
| Links and buttons in the tiles | Not any more. Put them on top |
| `gridIndices`, `displacement` and the other helpers | Gone |

## State Flow Diagram

```
                 the pointer comes near, or a finger presses
  ┌──────────┐ ─────────────────────────────────────────────► ┌─────────┐
  │ standing │                                                │ leaning │ ◄─┐
  │  still   │ ◄───────────────────────────────────────────── └─────────┘   │ it moves
  └──────────┘   it goes away, leaves the window,                  └────────┘
                 or a finger lifts or starts to scroll
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `cols`, `rows` | `number` | `12`, `6` | How many tiles across and down. They're always square. |
| `reach` | `number` | `3` | How far away a tile can be and still notice the pointer, counted in tiles. |
| `repel` | `boolean` | `false` | Back away from the pointer, instead of gathering round it. |
| `cell` | `Snippet<[row, col]>` | a dot | What goes in each tile. Rows and columns count from 0. |

## Edge Cases

| Situation | What happens |
|---|---|
| Less motion | They stand still. |
| No JavaScript | They stand still. |
| A page that reads from right to left | Columns still count from the left. |
| A tile pushed past the edge | It's cut off there, so your page never gets wider. |
| You scroll without moving the mouse | They catch up the next time it moves. |
| A few hundred tiles | Only the ones in reach do any work, and 400 moths kept up in our test browsers. More than that is a lot to ask of a phone. |
| It's inside something turned with a CSS `rotate` | It leans the wrong way. Making it bigger or smaller with `scale` is fine. |
| It's in a row with `display: flex` | It takes all the width it can. Put it in a box of its own. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/MagnetGrid.svelte     the component
src/lib/components/MagnetGrid.md         this guide
src/lib/components/MagnetGrid.test.ts    quick tests
src/routes/magnetgrid/+page.svelte       the demo
tests/magnetgrid.spec.ts                 tests in real browsers
```
