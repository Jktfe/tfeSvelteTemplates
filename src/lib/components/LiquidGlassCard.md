# LiquidGlassCard

## What Does It Do? (Plain English)

Lay text over a colourful background and let the colours blur through the card. Move the pointer across it to catch a highlight that follows your hand.

## How It Works (Pseudo-Code)

```
draw a translucent card over the background
blur the area behind the text
on hover, try a stronger distortion using an SVG filter
on pointer move, place the highlight at the pointer
on exit, return the highlight to the centre
```

## The Core Concept: What the glass can see

The browser samples the pixels behind the card. A solid wall of one colour looks much the same after blurring. A stripe or a change of colour gives the glass something to soften. The text sits above the filter and stays sharp.

## Recipes

Copy `LiquidGlassCard.svelte` into `src/lib/components/`. Try this in `src/routes/+page.svelte`.

```svelte
<script lang="ts">
	import LiquidGlassCard from '../lib/components/LiquidGlassCard.svelte'
</script>

<div style="padding: 2rem; color: white; background: linear-gradient(125deg, #301453 45%, #075985 45%)">
	<LiquidGlassCard seed={7}>
		<h2>Brighton Pier</h2>
		<p>Admit one · Doors at 19:30</p>
	</LiquidGlassCard>
</div>
```

Move the colour boundary from 45% to 70% and watch where the soft edge appears. Test the text over both colours.

## State Flow Diagram

```mermaid
stateDiagram-v2
    [*] --> Centred
    Centred --> Hovered : pointer enters
    Hovered --> Centred : pointer leaves
```

## Props Reference

| Prop | Type | Default | Purpose |
| --- | --- | --- | --- |
| `children` | Snippet | Required | Content inside the card. |
| `seed` | number | `Math.random()` | Starting value for the SVG distortion pattern. |
| `class` | string | Empty | Extra classes on the glass surface. |

## Edge Cases

- Browsers vary in their support for SVG backdrop filters. Make the text legible even if the distortion is absent.
- Reduced motion stops pointer tracking. The hover filter can still change.
- Multiple cards share the same SVG filter ID, so different seeds may look alike on one page.

## Dependencies

Svelte 5, CSS and the SVG filter included in the component.

## File Structure

- `src/lib/components/LiquidGlassCard.svelte` contains the component.
- `src/lib/components/LiquidGlassCard.md` contains this guide.

## Page theme

The glass tint, edge, shadow and highlight adapt. Choose text colours for the backdrop you supply. The card leaves the colour scheme of any controls inside it alone. Set `data-theme="light"` or `data-theme="dark"` on the page or a surrounding section. Without a choice, the system setting applies. See [Theming](../../../docs/THEMING.md).
