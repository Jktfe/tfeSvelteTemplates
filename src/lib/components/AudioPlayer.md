# AudioPlayer

## What Does It Do? (Plain English)

A drop-in replacement for the browser's native `<audio controls>` — a clean, themeable player with play/pause, a scrubbing timeline, volume + mute, cover art, and proper loading/error announcements. You bring an audio URL; it brings a UI that matches your site instead of the browser's default chrome.

## How It Works (Pseudo-Code)

```
render a hidden native <audio> (bind:this, bind:paused, bind:currentTime, bind:duration)
playing = $derived(!paused)            ← single source of truth, no sync handlers
play/pause button → audioEl.play()/pause() (play() rejection = autoplay-block → role=alert)
scrubber (range input) ⇄ bind:value currentTime
volume slider + mute button → $effect writes volume/muted to the element
onerror → role=alert message
```

## The Single-Source-of-Truth Pattern

Two booleans (`paused` + `playing`) kept in sync by event handlers is the classic audio-player bug farm. This component binds only the element's own `paused` and derives `playing` from it — ending a track, pausing, or browser intervention all flow through one channel, so the UI can never disagree with the media.

## State Flow Diagram

```
paused (initial) ──play()──▶ playing ──pause()/ended──▶ paused
   │                            │
   └── play() rejected ──▶ role=alert (autoplay blocked)
load error ──▶ role=alert (failed to load)
```

## Props Reference

| Prop | Type | Default | Description |
|---|---|---|---|
| src | `string` | required | Audio URL |
| title | `string` | `'Unknown Track'` | Track title |
| artist | `string` | `'Unknown Artist'` | Artist name |
| coverArt | `string` | `''` | Cover image URL |
| loop | `boolean` | `false` | Loop the track |
| preload | `'none' \| 'metadata' \| 'auto'` | `'metadata'` | Native preload hint |
| cover | `Snippet` | — | Overrides the whole cover-art region |

## Edge Cases

- **Autoplay policies**: `play()` rejections are caught and announced — never an unhandled rejection.
- **Load failure**: `onerror` surfaces a `role="alert"` message instead of a dead button.
- **Theming**: every colour runs through `--ap-*` custom properties with a `prefers-color-scheme: dark` flip.
- **Keyboard**: buttons and both range inputs are natively operable (Tab, Enter, arrows).

## Dependencies

Zero. Native `HTMLAudioElement` + Svelte 5 bindings only — no howler/tone/wavesurfer.

## File Structure

```
src/lib/components/AudioPlayer.svelte   — component
src/lib/components/AudioPlayer.md       — this doc
src/lib/components/AudioPlayer.test.ts  — 8 DOM-contract tests
src/routes/audioplayer/+page.svelte     — demo
```
