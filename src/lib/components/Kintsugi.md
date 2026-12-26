# Kintsugi

## What Does It Do? (Plain English)

Each picture arrives in nine pieces, in a heap, as if somebody had dropped it. As you scroll, they rise and slide together until they fit. There's a moment's pause, and then gold runs along the cracks. Scroll back, and it breaks again.

Kintsugi (say "kin-tsoo-ghee") is how Japanese potters mend broken bowls. The word means joining with gold. The crack isn't hidden: it becomes the best part.

Use it for a few pictures with a story, such as repairs, a restoration, or before and after.

## How It Works (Pseudo-Code)

```text
put the same picture on the page nine times, one on top of another
cut a different piece out of each one
draw gold lines on top, through the same dots as the cuts

as the picture comes up the page:
  lift each piece off the heap, and turn it straight
  wait a moment
  run the gold along the two long cracks, then the branches
```

## Joining the Dots

Every piece is a list of dots, joined up with straight lines. Pieces next to each other use the same dots, so they always fit. The gold uses them too, so it always follows the cracks.

To change the break, move a dot in `points`. Everything that touches it moves as well.

One set of dots makes four different breaks: the second picture has it flipped left to right, the third upside down, and the fourth both. The fifth is the same as the first.

## Scrolling Is the Clock

Most animations run by themselves. This one has `animation-timeline`, which ties it to where the picture is on the screen. The pieces have met by the time it's a little below the middle, and the gold is finished just as it gets there, so you can see the whole picture. No JavaScript is listening, so it stays smooth.

## State Flow Diagram

```text
in pieces → together → a pause → the long cracks fill → the branches fill → mended
            (scrolling down goes this way, and scrolling up goes back)

less motion, or an older browser → always mended
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `pictures` | `KintsugiPicture[]` | — (required) | Your pictures, in order. |

Each picture has:

| Field | Type | What it is |
| --- | --- | --- |
| `src` | `string` | The picture's address. About 1200 pixels wide is plenty. |
| `alt` | `string` | What it shows, for people who can't see it. |
| `title` | `string` | The big words underneath, if you like. |
| `text` | `string` | A smaller line under those, if you like. |

To change the gold, set `--tfe-kintsugi-gold` on anything round it. The words take their colour from your page.

## Edge Cases

- **The pieces don't move:** something round it probably has `overflow: hidden`, `auto` or `scroll`. They then follow that box instead of the page. Use `overflow: clip`, which looks the same.
- **Older browsers:** without scroll animations, every picture is already mended, gold and all.
- **Less motion, or on paper:** the same. Every picture is mended and still.
- **At the very bottom of a page:** nobody can scroll any further, so the pictures there finish mending as the page runs out. They're also mended on a page too short to scroll.
- **Bright pictures:** gold shows best on dark ones. It has a thin dark edge, to help on the others.
- **Words nearby:** the pieces never cover them. The heap lies on the picture's own bottom edge, so nothing sticks up above the picture, or reaches the words below.
- **Shape:** pictures are cropped to 3:2, round their middle.
- **Screen readers:** each picture is described once, not nine times.

## Dependencies

Svelte 5, and nothing else.

## File Structure

```text
src/lib/components/Kintsugi.svelte    the component
src/lib/components/Kintsugi.md        this guide
src/lib/components/Kintsugi.test.ts   unit tests
src/routes/kintsugi/+page.svelte      the demo
tests/kintsugi.spec.ts                browser tests
```
