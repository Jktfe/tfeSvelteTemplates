# MembraneHero

## What Does It Do? (Plain English)

Press the wallpaper and something presses back. Pick [MeshGradient](/meshgradient) for drifting colour, or [PortfolioPhotographer](/portfolio-photographer) for a moving strip of photographs.

```svelte
<script lang="ts">
  import MembraneHero from '#lib/components/MembraneHero.svelte';
</script>

<MembraneHero label="Press the wallpaper">
  <h1>Please do not feed the wallpaper.</h1>
  <p>Pickle has found a way behind it.</p>
  {#snippet behind()}🐾{/snippet}
</MembraneHero>
```

## How It Works (Pseudo-Code)

1. Put the words above a button painted with CSS gradients.
2. Make the wallpaper swell under the mouse. A tap uses the spot you touched. Enter or Space aims near the middle.
3. Reveal the shape inside the patch. Let it spring back once and stop.

## State Flow Diagram

Still → press → reveal → spring back → still.

Scrolling the sheet away or hiding the tab clears the press. There’s no timer or drawing loop.

## Props Reference

| Prop | What to pass |
| --- | --- |
| `children` | Your heading, words and links between the tags. |
| `label` | The button text. Defaults to “Press here”. |
| `behind` | Optional decoration. Leave it out for a plain bulge. |
| `class` | Extra classes on the wrapper. |

## Edge Cases

Keep the decoration small, about 72px across. It’s hidden from screen readers, so put important words and links in the main content. With reduced motion, a press reveals a still picture. Press again to put it away. Without JavaScript the wallpaper stays still and the words and links work.

## Coming from the old version

Copy one file. Move the eyebrow, headline, subhead and links between the tags. The three palettes, drifting dot, animated letters and pause setting have gone. Nothing moves on its own.

## Dependencies

Only Svelte 5.

## File Structure

Copy `MembraneHero.svelte`. It includes the styles and exports the MembraneHeroProps type.
