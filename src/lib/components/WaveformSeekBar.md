# WaveformSeekBar

## What Does It Do? (Plain English)

A live audio waveform that **is** the seek bar — bars move with the music (via the Web Audio AnalyserNode), the played region tints, and clicking or dragging anywhere on the waveform seeks the track there. The SoundCloud signature interaction, zero dependencies.

## How It Works (Pseudo-Code)

```
on mount (client only):
    if Web Audio exists: create/borrow AudioContext → MediaElementSource → AnalyserNode
    else: degrade to seek-bar-only (nothing breaks, just no live bars)
while playing: rAF loop → getByteTimeDomainData (waveform) or getByteFrequencyData (bars)
    → decimate to ≤300 columns → draw; played fraction tinted via currentTime/duration
pointer down/drag on canvas → fraction × duration → audio.currentTime
keyboard: ←/→ ±5s · PageUp/Down ±30s · Home/End to bounds
paused → rAF cancelled (idle-off); seeks repaint once so the tint still tracks
```

## Sharing an AudioContext

Pass `audioCtx` when pairing with AudioPlayer (or anything else on the same page) — one context per page is the polite ceiling, and `createMediaElementSource` throws if the same element is sourced twice. The component only closes contexts it owns.

## State Flow Diagram

```
mounted ──Web Audio?──▶ live (suspended shimmer until first gesture)
   │                        │ play → rendering loop │ pause → idle
   └── no Web Audio ──▶ degraded (full seek + keyboard, static canvas)
```

## Props Reference

| Prop | Type | Default | Description |
|---|---|---|---|
| audio | `HTMLAudioElement` | required | Element to visualise + seek |
| audioCtx | `AudioContext` | — | Shared context (we create one otherwise) |
| mode | `'waveform' \| 'bars'` | `'waveform'` | Time- vs frequency-domain |
| height | `number` | `64` | Canvas height (px) |
| class | `string` | `''` | Extra classes |

## Edge Cases

- **Autoplay policy**: AudioContext starts suspended — a shimmer placeholder shows until the first gesture resumes it.
- **No Web Audio** (test envs, ancient browsers): full seek + keyboard still work; the canvas simply stays quiet.
- **Rapid dragging**: pointer capture keeps the seek glued to the pointer outside the canvas.
- **SSR**: all Web Audio work is inside `onMount` — server render is a static box.

## Dependencies

Zero. Web Audio API + Canvas 2D only (no wavesurfer/tone).

## File Structure

```
src/lib/components/WaveformSeekBar.svelte   — component
src/lib/components/WaveformSeekBar.md       — this doc
src/lib/components/WaveformSeekBar.test.ts  — 6 DOM/a11y contract tests
src/routes/waveformseekbar/+page.svelte     — demo (paired with an audio track)
```
