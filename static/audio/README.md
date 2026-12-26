# Demo audio

## Relaxing Sounds to Keep You Awake

`fridge.mp3`, `tap.mp3` and `crisps.mp3` are the AudioPlayer demo's album, about 15 seconds each and 237 KB in all. `node scripts/make-sounds.mjs` makes them out of sums, so nobody else's recording is in there. The fourth track, *The Neighbours, Being Considerate*, has no sound on purpose.

They're CC0 1.0 (public domain), like the tune below.

## The sample tune

`sample-tune.mp3` is a 19-second, mono, 48 kbps tune (116 KB) used by the WaveformSeekBar demo. It was written for this repository and generated with code, so it is original: it contains no recording or sample from anyone else.

Licence: CC0 1.0 (public domain). Copy it into your own project, change it or replace it, with no credit needed. It is not covered by the repository's MIT licence, so you do not need to carry that along either.

### How it was made

Twelve notes (a rising C major figure that turns through F and D minor) are repeated four times. Each note is a sine wave plus a quieter octave above it, with a quick fade-out. A soft bass note changes every four notes. Python's `wave` module wrote a 22.05 kHz WAV and ffmpeg encoded it:

```bash
ffmpeg -i tune.wav -codec:a libmp3lame -b:a 48k sample-tune.mp3
```

Any MP3 works in the players; swap the `src` for your own file.
