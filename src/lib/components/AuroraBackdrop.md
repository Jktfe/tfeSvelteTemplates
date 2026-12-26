# AuroraBackdrop

## What Does It Do? (Plain English)

It fills a box with slow, soft light, like the Northern Lights. Put it behind a headline. There are three sets of colours: green and blue, gold and rose, or sea blue.

## How It Works (Pseudo-Code)

```
paint a dark box
lay four big gradients on top, each a circle of light, dark, light, dark
    blur them
    turn each one at its own speed, every other one backwards
    where they overlap, keep whichever is lighter
darken the corners a little
```

CSS does all the moving. There's no JavaScript running while it turns.

## Why It Never Looks the Same Twice

The four layers take 8, 13, 19 and 29 seconds to go round. No smaller number (except 1) divides into any of those, so it would be nearly 16 hours before all four lined up again.

Each one also starts part of the way round, thanks to a negative `animation-delay`. So it looks as if it was already going when you arrived.

## Making It Look Like a Sky

The light spreads out from the middle, as if from the middle of a clock. Hide the middle, and it looks far more like a sky. Make the backdrop twice as tall as your box, so that its middle sits on the bottom edge:

```svelte
<script lang="ts">
  import AuroraBackdrop from '#lib/components/AuroraBackdrop.svelte';
</script>

<div style="position: relative; height: 26rem; overflow: hidden">
  <div style="position: absolute; inset: 0 0 -100%">
    <AuroraBackdrop palette="dawn" />
  </div>
  <h2 style="position: relative; color: #f4f1ea">Good morning</h2>
</div>
```

For light that comes from above, as it does under water, use `inset: -100% 0 0`.

## State Flow Diagram

```
turning ──paused──► holding still ──not paused──► turning, from the same place

asked for less motion ──► never turns
```

## Props Reference

| Prop | Type | Default | Description |
|---|---|---|---|
| `palette` | `'classic' \| 'dawn' \| 'deep'` | `'classic'` | Green and blue, gold and rose, or sea blue |
| `intensity` | `number` | `1` | How slowly it turns. Below 1 is quicker, above 1 is slower. It stops getting quicker at 0.25 |
| `blur` | `number` | `20` | How soft the edges are, in pixels |
| `paused` | `boolean` | `false` | Holds the colours still |
| `class` | `string` | `''` | Your own class names, for the outside |

## Edge Cases

| What if…? | What happens |
|---|---|
| Your words are hard to read | Light colours move behind them all the time, so use large, pale words with a dark `text-shadow` |
| Somebody finds the movement distracting | It never stops by itself, so give them a button that sets `paused` |
| They've asked for less motion | It holds still |
| The box is short | It's always at least 360 pixels tall, so give the box `overflow: hidden` |
| A slow phone | The blur is the hard work. A smaller `blur`, or a smaller box, helps |
| A screen reader | It says nothing, as it's only decoration |

## Dependencies

None. It's one file of Svelte and CSS.

## File Structure

```
src/lib/components/AuroraBackdrop.svelte    the component
src/lib/components/AuroraBackdrop.md        this guide
src/lib/components/AuroraBackdrop.test.ts   its tests
src/routes/aurora-backdrop/+page.svelte     the demo
```
