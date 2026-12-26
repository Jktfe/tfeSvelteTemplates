# EqualizerBars

## What Does It Do? (Plain English)

EqualizerBars is a row of little bars that move to music. Give it an `<audio>` element, and it listens. With nothing to listen to, the bars just dance, which is handy for "now playing" or "working on it".

## How It Works (Pseudo-Code)

```
if there's some audio:
  when it starts playing:
    ask the browser to let us listen
    on every frame, for each bar:
      how loud is the loudest of its notes?
      make the bar that tall
  when it stops, let the bars drop

if there isn't, or we can't hear it:
  let CSS make the bars dance
```

## The Core Concept: Sharing Out the Notes

An `AnalyserNode` is part of the browser. It takes the sound at this moment and splits it into notes, with a number for how loud each one is.

Each bar looks after a few of them. Low notes are in the middle and high ones are at both ends, so both halves match.

```js
80 * 16 ** (outwards / bars)
```

Our ears hear notes by multiplying: going up an octave doubles the number. So each bar covers a bigger stretch of notes than the one before it. If they were shared out evenly, nearly all the music would land on the first bar or two.

The bars go from 80 to 1,280 hertz, because that's where most of a tune is. If yours is all cymbals and birdsong, make the `16` bigger to reach higher notes.

## Never Silence the Music

To listen, we have to send the sound through an `AudioContext`. If that hasn't been allowed to start yet, the sound goes in and never comes out.

So we wait for `context.resume()` to finish before touching the sound. If it never does, the music plays as usual, and the bars dance by themselves.

## State Flow Diagram

```
             play                    we can hear it
  ┌───────┐ ──────► ┌─────────┐ ──────────────────► ┌───────────┐
  │ still │         │ dancing │                     │ listening │ ◄─┐ every frame
  └───────┘ ◄────── └─────────┘                     └───────────┘ ──┘
      ▲      pause                                        │
      └───────────────────────────────────────────────────┘
                          pause, or the end
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `audio` | `HTMLMediaElement` | — | The `<audio>` or `<video>` to listen to. |
| `paused` | `boolean` | `false` | Stops the bars moving. The music carries on. |
| `bars` | `number` | `12` | How many bars. |

Set the size with `font-size`, and the colour with `color`, on whatever is around it.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `active={false}`, or `playing={false}` | `paused`. You can turn it off again too, which `active` couldn't. |
| `height={48}` | `font-size: 48px` on the parent |
| `color="#38bdf8"` | `color: #38bdf8` on the parent |
| `variant`, `speed`, `seed` | Gone |
| `ariaLabel` | Gone. Screen readers skip the bars, so say what's happening in words nearby. |
| `class` | Gone. Put your class on the parent. |
| `clampBars`, `seededHeights` and the other helpers | Gone |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Someone prefers less motion | The bars stand still, even while music plays. |
| The browser won't let us listen | The music plays as usual, and the bars dance. |
| The tune comes from another website | Put `crossorigin="anonymous"` on the `<audio>`. Without it, browsers **silence the sound** once we listen in. The other website has to allow it too. |
| Something else on your page already listens to that `<audio>` | Browsers only allow one, so the bars dance instead. |
| Two EqualizerBars share one `<audio>` | Both move to it. |
| The `<audio>` variable isn't `$state` | The bars never find out about it, and just dance. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/EqualizerBars.svelte   # the component
src/lib/components/EqualizerBars.md       # this guide
src/lib/components/EqualizerBars.test.ts  # unit tests
tests/equalizerbars.spec.ts               # tests in real browsers
src/routes/equalizerbars/+page.svelte     # the demo page
```
