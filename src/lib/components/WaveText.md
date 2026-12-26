# WaveText

## What Does It Do? (Plain English)

WaveText sits your words on a wave. Point at them, and the wave rolls through the letters. Move away, and it stops where it is.

## How It Works (Pseudo-Code)

```
split the words into letters

give every letter the same animation: up, down, with a small tilt
start each letter a little later than the one before
pause them all

when someone points at the words:
    un-pause them
```

## The Core Concept: A Paused Animation Is a Pose

Each letter only goes up and down. The wave appears because each one is at a different point in the same move:

```css
animation-delay: calc(var(--duration) * (var(--place) / var(--length) - 100));
```

`--place` counts the letters: 0, 1, 2 and so on. With 12 letters on a wave, letter 6 is half a wave behind letter 0, so it's at the top while letter 0 is at the bottom.

The `- 100` makes the delay negative, which tells the browser "you began this a while ago". So even while it's paused, each letter is already part-way through. That's what holds the still wave in shape.

## CSS Animation Strategy

There are two animations. `bob` moves a letter up and down, and `tilt` leans it. `tilt` runs a quarter of a wave ahead, because a letter on water leans most half-way up, and sits level at the top and bottom.

They use `translate` and `rotate`, which don't move anything else on the page. The colour, font and size come from whatever the words are inside.

## State Flow Diagram

```
          point at it, Tab to it, or playing={true}
 still ─────────────────────────────────────────────► rolling
   ▲                                                     │
   └────────── move away (it stops where it is) ─────────┘

 less motion: always still
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `text` | `string` | — | The words on the wave. |
| `height` | `number` | `0.2` | How far letters move up and down, compared to their size. `0.2` is a fifth of a letter. |
| `length` | `number` | `12` | How many letters fit on one wave. |
| `duration` | `number` | `2000` | How long each wave takes to pass, in milliseconds. |
| `playing` | `boolean` | `false` | Keeps the wave moving, instead of waiting for someone to point at it. |

If you use `playing`, give people a button to stop it, as the demo does. Movement that never ends makes a page hard to read for some people.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `amplitude`, `wavelength` | `height`, `length`. They're measured in letters now, not drawing units. |
| `speed` | `duration`. A speed of `0.5` is `2000`. |
| `height` (the box) | Gone. It's as tall as the words. |
| `trigger` | Gone. For a click, change `playing` from your own button. |
| `bind:playing` | `playing`. It no longer changes by itself. |
| `align` | Gone. Use `text-align` on whatever it's inside. |
| `label`, `class` | Gone. |
| `--wave-text-…` colours, font and size | Gone. Set `color` and `font` on whatever it's inside. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| JavaScript is turned off | It all still works. |
| Someone prefers less motion | They see the wave, but it doesn't move. |
| Someone uses a touch screen | It stays still, unless you set `playing`. |
| It's inside a link or a button | It also moves when someone reaches that with Tab. |
| The words don't fit on one line | They wrap between words. |
| One word is wider than the screen | It sticks out. Use smaller text. |
| The words change | The wave starts again, so new letters are in step with the rest. |
| Someone copies it, or uses a screen reader | They get the words as ordinary text. |
| The words have emoji | Each emoji moves as one letter. |
| The words are in Arabic, or another joined-up script | Don't use this. Splitting the letters breaks the joins. |
| The words are in Hebrew | They come in the right order, on any page. The exception is a run of several English words inside a Hebrew headline: those come out in reverse. |
| It's inside an underlined link | The underline waves with the letters. |
| Your heading has gradient letters (`background-clip: text`) | Use a plain colour. With a gradient, the words disappear. |
| The browser is too old for `translate` | The words sit in a straight line. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/WaveText.svelte    the component
src/lib/components/WaveText.md        this guide
src/lib/components/WaveText.test.ts   unit tests
src/routes/wavetext/+page.svelte      the demo
tests/wavetext.spec.ts                browser tests
```
