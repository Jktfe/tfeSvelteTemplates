# AudioPlayer

## What Does It Do? (Plain English)

It plays a sound, and shows its name, who made it and a picture. Press play on one, and any other AudioPlayer stops.

**Think of it like:** a jukebox. It can only play one record at a time.

**Do you need it?** The browser has a player of its own: `<audio controls src="/my-song.mp3">`. Use that if you don't mind it looking different in every browser. Use this one for a title, a picture, and the same look everywhere.

## How It Works (Pseudo-Code)

```
put an ordinary <audio> on the page, with the browser's own buttons
when our JavaScript arrives, hide those and draw ours

when somebody presses play:
  stop the one that was playing
  play this one
  tell the phone's lock screen its name and picture

if it has to wait, say "Loading…"
if it can't play, say so, and try again the next time they press
```

## The Browser Does the Playing

There's only ever one `<audio>`, and our buttons just tell it what to do. So if somebody presses play before our JavaScript arrives, the sound carries on when the buttons change over.

That's why `time`, `length` and `paused` start empty in the code. Svelte then reads them from the `<audio>`. If `time` started at `0`, that would send the sound back to the beginning.

## One at a Time

`playing` is in the `<script module>` part of the file, so every AudioPlayer on the page shares it. When one starts, it stops the one in `playing`, and then puts itself there. It leaves your own `<audio>` and `<video>` alone.

## Moving Through the Sound

The bar is a real range input, so mice, fingers and screen readers all know what to do with it. The arrow keys jump 5 seconds, or a tenth of the way if it's a short sound. Home and End go to the start and the finish.

To see the shape of the sound as well, look at WaveformSeekBar. It works with a plain `<audio>`.

## Where's the Volume?

There's a mute button, but no volume slider. iPhones ignore it when a page tries to change the volume, and everybody has volume buttons on whatever they're using.

## Colours

It follows the page's light or dark theme. Set `--player-colour` on something around it to change the play button and the bar. The play sign on the button is white in light mode and nearly black in dark mode, so pick a dark colour for one and a pale one for the other: `--player-colour: light-dark(#b3261e, #ffb4a9)`.

## Coming From the Old Version

| Before | Now |
|---|---|
| `coverArt` | `picture` |
| "Unknown Track" and "Unknown Artist" | `title` is required. With no `artist`, there's nothing there |
| The volume slider | Gone. See above |
| `--ap-accent` | `--player-colour` |
| The other `--ap-` colours | Gone. Change them in the file, as it's yours now |
| The title was a heading | It's a paragraph, so four players don't add four headings to your page |

## State Flow Diagram

```
 paused ── press play ──► loading ── enough has arrived ──► playing
   ▲                        │                                  │
   │                        └── it won't load ──► a message    │
   │                                                 │         │
   │                              press play to try again      │
   └──── pause, the end, or another player starts ─────────────┘
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `src` | `string` | — | Where the sound is. |
| `title` | `string` | — | What it's called. |
| `artist` | `string` | — | Who made it. |
| `picture` | `string` | — | Where a square picture is. A phone's lock screen can show it too. |
| `cover` | `Snippet` | — | Draws something of your own in place of the picture. |
| `muted` | `boolean` | `false` | Starts with no sound. Use `bind:muted` to change it yourself. |
| anything else | | | Goes to the `<audio>`, such as `loop`, `preload` or `onended`. Your own `onplay` and the rest run as well as ours. |

## Edge Cases

| Situation | What happens |
|---|---|
| The file is missing | It says "This sound won't load." Pressing play tries again, in case their connection is back. |
| The connection is slow | It says "Loading…" until there's enough to play. |
| The browser refuses to play it | It says so, and asks them to press play again. |
| You change `src` | The old message goes, and the new sound is ready to play. |
| It's a radio station, which never ends | There's no bar, only how long they've been listening. Change `title` for each song, and the lock screen follows. |
| It's longer than an hour | The time is written as `1:02:03`. |
| No JavaScript | The browser's own player stays. |
| The page reads right to left | The words do too, but the bar still goes from left to right, as it does on other players. |

By default, the browser fetches just enough to know how long the sound is. With `preload="none"` it fetches nothing until somebody presses play, and the length shows up then.

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/AudioPlayer.svelte    the component
src/lib/components/AudioPlayer.md        this guide
src/lib/components/AudioPlayer.test.ts   quick tests
src/routes/audioplayer/+page.svelte      the demo
tests/audioplayer.spec.ts                tests in real browsers
scripts/make-sounds.mjs                  makes the demo's sounds
```
