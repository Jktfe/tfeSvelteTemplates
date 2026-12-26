# ComicReader

## What Does It Do? (Plain English)

ComicReader shows a whole comic page, then takes you round it one panel at a time. Press Next and the camera glides in close. It's handy on a phone, where a full page is too small to read.

## How It Works (Pseudo-Code)

```text
show the whole page as a grid of panels
Next, Back, an arrow key, a swipe or a tap → choose a panel
work out the zoom that makes that panel nearly fill the window
slide the page until the panel is in the middle
turn the lights down, and fit the window round the panel
after the last panel → zoom back out to the whole page
```

## Lay Out Your Page

Everything you put directly inside `<ComicReader>` is a panel. The page is six columns wide:

| You want | Give the panel |
| --- | --- |
| Two in a row | Nothing, that's the default |
| A full row | `style="grid-column: span 6"` |
| Three in a row | `style="grid-column: span 2"` |

A panel can be a picture, or a `<figure>` with speech bubbles on top. Size the words in `cqi`, which means "a hundredth of the page's width". Then they shrink with the page, and grow when the camera moves in.

Give each picture `alt` text that tells that part of the story. Someone using a screen reader can then read the whole comic from start to finish.

## How the Camera Works

There's no real camera. The whole page is made bigger with `scale`, and moved with `translate`, until one panel fills the window. CSS animates the change, so the script only has to work out where to stop.

While you read, the window is 3 by 2, or taller for a tall panel, but never taller than your screen can show, so a phone held sideways sees the whole picture. A wide panel gets a dark band above and below. The buttons sit on top, so they don't move when the window changes height.

## State Flow Diagram

```text
whole page ── Next ──▶ panel 1 ── Next ──▶ panel 2 … last panel ── Next ──▶ whole page
any panel ── Esc, or See whole page ──▶ whole page
anywhere ── tap a panel, or Tab to a link in it ──▶ that panel
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | — | The panels, in reading order. |
| `title` | `string` | `'Comic'` | The comic's name, for screen readers. |
| `panel` | `number` | `-1` | Which panel is showing, counting from 0. `-1` is the whole page. Works with `bind:panel`. |
| `class` | `string` | `''` | A class for the outer element. |

Set `--comic-paper`, `--comic-ink` or `--comic-count` to change the colours. While you read, the window turns the colour of the ink.

## Edge Cases

- **Without JavaScript,** the whole page is there to read, but the buttons do nothing.
- **People who prefer less motion** see the camera cut from panel to panel instead of gliding.
- **Swiping up or down** still scrolls your site, and pinching still zooms.
- **Alt, Ctrl and ⌘ with an arrow** are left alone, so your browser’s Back still works.
- **The whole page keeps its own shape.** A very tall page makes a tall window, so split a long story into several comics.
- **If the window would be partly out of sight** when you start reading, or go on, your page scrolls to bring the comic up. If your header sticks to the top, set `--comic-scroll-margin` to its height.
- **Pictures that load late** change the page's height, and the camera moves to match. Give them a `width` and `height` to avoid the jump.

## Dependencies

Svelte only.

## File Structure

- `ComicReader.svelte` — copy this file.
- `ComicReader.test.ts` and `tests/comic-reader.spec.ts` — tests.
- `src/routes/comicreader/+page.svelte` — *The Night Off*, eight painted panels.
