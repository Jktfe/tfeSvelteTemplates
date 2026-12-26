# WaveformSeekBar

## What Does It Do? (Plain English)

It draws the shape of a whole song, loud parts tall and quiet parts short, before you press play. Click or drag anywhere to jump there. The part you have heard changes colour.

## How It Works (Pseudo-Code)

```
when the <audio> knows its file:
    fetch the file and decode it (nothing plays, no click needed)
    split it into 80 slices and keep the loudest moment in each
    draw each as a bar
as the song plays: colour the bars up to currentTime / duration
on click, drag or key: set audio.currentTime
if the file cannot be read: keep flat bars, seeking still works
```

## Why a Real Range Input

An invisible `<input type="range">` lies over the bars. The browser already knows how to click, drag, touch-drag and tell a screen reader about a slider, so the component only changes the arrow key steps to something you can hear.

On a phone, a finger moves a slider the moment it lands, even when the person is only scrolling past. The browser then sends `pointercancel`, and the component puts the song back where it was.

## Playing Nicely With Other Components

It never connects to the audio, so it can share an `<audio>` element with a visualiser such as EqualizerBars.

## State Flow Diagram

```
flat bars ──file read──▶ shaped bars
    │                        │
    └── unreadable: stays flat, still seeks
    └── audio fails to load: message shown
```

## Props Reference

| Prop | Type | Default | Description |
|---|---|---|---|
| audio | `HTMLAudioElement` | required | The `<audio>` to move through |
| height | `number` | `72` | Height in pixels |
| class | `string` | `''` | Extra classes |

Colours: `--wfsb-bar`, `--wfsb-progress`, `--wfsb-error`.

**Moving from the old version:** `mode` and `audioCtx` have gone. The bars now show the whole song, not the sound of the moment.

## Edge Cases

- **Long recordings:** the whole file is downloaded and decoded in memory. It suits songs and clips, not hour-long podcasts.
- **Files on another site:** without CORS permission the bars stay flat.
- **`preload="none"`:** the bars stay flat until the audio starts loading.
- **SSR:** all the reading happens in the browser.

## Dependencies

Zero. Only the browser's own `fetch` and `OfflineAudioContext`.

## File Structure

```
src/lib/components/WaveformSeekBar.svelte   — component
src/lib/components/WaveformSeekBar.md       — this guide
src/lib/components/WaveformSeekBar.test.ts  — slider and keyboard tests
src/routes/waveformseekbar/+page.svelte     — demo
```
