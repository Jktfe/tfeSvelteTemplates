# CRTScreen

## What Does It Do? (Plain English)

[TerminalWindow](/terminalwindow) types a transcript. CRTScreen makes anything you put inside it look like an old television.

The words are still ordinary HTML. You can select a headline, follow a link or press a button. The screen stays dark even on a light page.

```svelte
<script lang="ts">
  import CRTScreen from '#lib/components/CRTScreen.svelte';
</script>

<CRTScreen profile="broadcast" roll>
  <h2>Lostfax · Weather</h2>
  <p>Unusually dark tonight. The moon is still in the bucket.</p>
</CRTScreen>
```

## How It Works (Pseudo-Code)

1. Round the corners of the frame. Shade the edges and paint fine horizontal lines behind the words.
2. Give the letters a soft shadow in their own colour. The letters themselves stay straight.
3. If you ask for a roll, move one faint band down the screen every eight seconds. It lets clicks and text selection pass through.

## State Flow Diagram

Pause the picture → hold the band in place → Resume the picture → carry on from the same spot.

The screen starts still unless you set `roll`. With reduced motion, forced colours or scripting disabled, there’s no band and no pause button. Forced colours also remove the glow and lines.

## Props Reference

| Prop | What to pass |
| --- | --- |
| `children` | The content between the tags. |
| `profile` | `amber` (default), `green` or `broadcast` for white lettering. |
| `roll` | Add the travelling band and its pause button. Off by default. |
| `class` | Extra classes on the frame. |

## Edge Cases

Use short headings and let text wrap. On a narrow screen, a fixed minimum width on a child can cut off its words. Give pictures and input boxes `max-width: 100%`. Use `box-sizing: border-box` to include padding and borders. For long preformatted text, use `white-space: pre-wrap`.

Native controls use a dark colour scheme. Let your own controls inherit the screen’s text colour and check the contrast of any backgrounds you add. If you have two screens, each pause button stops only its own band. Anything moving inside your own content needs its own controls.

## Coming from the old version

Use `broadcast` in place of `modern`. Replace numeric speeds such as `roll={4}` with `roll`. Remove `density`, `intensity`, `aberration`, `vignette` and `curved`. The frame draws the lines and corners in CSS. The old colour and timing helpers are gone.

## Dependencies

Only Svelte 5.

## File Structure

Copy `CRTScreen.svelte`. It includes the styles and exports the `ProfileName` type.
