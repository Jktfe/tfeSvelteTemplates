# PortfolioPhotographer

## What Does It Do? (Plain English)

It's the top of a photographer's page. Photos drift past in black and white, and turn to colour as they go through a big round lens. Your name goes underneath. People can pull the photos along with a mouse or a finger, or stop them with the button.

## How It Works (Pseudo-Code)

```text
Marquee moves the row of photos
two sheets of glass lie on top: one takes the colour out, one makes them darker
a round hole in the middle of both lets the colour through
a drawing of a lens sits round the hole, and its marks turn slowly
```

## Why Only the Middle Is in Colour

The photos themselves are always in colour. A plain grey sheet lies on top, with `mix-blend-mode: saturation`. That tells the browser to keep the photo's light and dark, but take how colourful it is from the sheet. Grey isn't colourful at all, so the photo turns black and white. A second sheet makes it darker.

A `mask` cuts the same round hole in both. The photos move and the hole doesn't, so each one lights up when it reaches the middle.

## Your Own Photos

Put them in your `static` folder, and write their addresses in `photos`. Any size will do, as they're all shown at the same height. About 900 pixels wide is plenty.

A `shape` crops a photo. `'1 / 1'` is a square, `'4 / 5'` is tall and `'16 / 9'` is wide. Mixing them makes the row look less like a queue.

Give every photo an `alt`. Screen readers read each one once, however many times it goes past.

## Your Own Colours

It's dark in both themes, as photos stand out best that way. To change it, set these on anything round it:

```css
.my-page {
	--portfolio-background: #10201c;
	--portfolio-ink: #f3ead8;
}
```

## State Flow Diagram

```text
drifting ↔ a mouse is over the photos (they wait)
drifting → pulled along → let go → glides → drifting
drifting ↔ paused, or reached with the Tab key (a still row that scrolls)
less motion → a still row that scrolls, and no button
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `photos` | `PortfolioPhoto[]` | — (required) | Your photos, each with `src` and `alt`. `shape` is optional. |
| `children` | `Snippet` | — | The words underneath: a heading, and a line or two. |
| `duration` | `number` | `60` | Seconds for all the photos to go past. |
| `label` | `string` | `'Photos'` | What screen readers call the row. |

## Edge Cases

- **Your heading:** use an `h1` if this is the top of the page, and an `h2` if it's further down. They look the same.
- **One or two photos:** they're repeated to fill the row, so people see the same one twice. Three or more look better.
- **No words:** leave them out, and you get the photos and the lens.
- **Less motion:** the row stays still and scrolls like any other. The lens still works as you scroll.

## Dependencies

`Marquee.svelte`, which goes in the same folder. No packages beyond Svelte 5.

## File Structure

```text
src/lib/components/PortfolioPhotographer.svelte    the component
src/lib/components/PortfolioPhotographer.md        this guide
src/lib/components/PortfolioPhotographer.test.ts   unit tests
src/lib/components/Marquee.svelte                  moves the photos
src/routes/portfolio-photographer/+page.svelte     the demo
tests/portfolio-photographer.spec.ts               browser tests
```
