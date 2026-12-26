# CinemaReel

## What Does It Do? (Plain English)

It's a dark cinema for your photographs. As you scroll to each one, a small spotlight swings in, goes a bit too far, comes back and finds it. Then the light opens until the whole picture is lit. Scroll on, and it closes again. Scroll back, and it all happens backwards.

Use it for a handful of pictures that deserve some drama: a trip, a project, or a story in five parts.

## How It Works (Pseudo-Code)

```text
over each picture lies a big dark sheet with a soft round hole in it

as the picture comes up the page:
  slide the sheet, so the hole passes over the picture
  slide it back, so the hole is in the middle
  make the sheet grow, until the hole is bigger than the picture
as it leaves: the same, backwards
```

## Scrolling Is the Clock

Most animations run by themselves. This one has `animation-timeline`, which ties it to where the picture is on the screen. At 0% the picture is just arriving at the bottom, at 50% it's in the middle, and at 100% it has just left at the top. No JavaScript is listening, so it stays smooth.

## Words You Can Always Read

Only the pictures go dark. The words underneath stay bright, so nobody has to scroll to exactly the right place to read them. Each picture's `alt` is read out as usual too, lit or not.

## State Flow Diagram

```text
dark → the spot swings in → finds it → opens → fully lit → closes → swings off → dark
       (scrolling down goes this way, and scrolling up goes back)

less motion, or an older browser → always fully lit
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `stills` | `CinemaReelStill[]` | — (required) | Your pictures, in order. |

Each still has:

| Field | Type | What it is |
| --- | --- | --- |
| `src` | `string` | The picture's address. About 1600 pixels wide is plenty. |
| `alt` | `string` | What it shows, for people who can't see it. |
| `title` | `string` | The big words underneath, if you like. |
| `text` | `string` | A smaller line under those, if you like. |

To change the colours, set `--cinema-reel-background` and `--cinema-reel-ink` on anything round it. Keep the background very dark, as the darkness over the pictures is black.

## Edge Cases

- **The light doesn't move:** something round it probably has `overflow: hidden`, `auto` or `scroll`. The light then follows that box instead of the page. Use `overflow: clip`, which looks the same.
- **Older browsers:** without scroll animations, every picture is simply lit.
- **Less motion, or on paper:** the same. Every picture is lit and still.
- **At the very top or bottom of a page:** nobody can scroll any further to light a picture there, so the lights come up by themselves. They're also up on a page too short to scroll.
- **Shape:** pictures are cropped to 4:3 on a phone, and 16:9 once the window is 768 pixels wide.

## Dependencies

Svelte 5, and nothing else.

## File Structure

```text
src/lib/components/CinemaReel.svelte    the component
src/lib/components/CinemaReel.md        this guide
src/lib/components/CinemaReel.test.ts   unit tests
src/routes/cinemareel/+page.svelte      the demo
tests/cinemareel.spec.ts                browser tests
```
