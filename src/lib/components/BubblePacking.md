# BubblePacking

## What Does It Do? (Plain English)

Compare positive values using coloured circles. An item worth twice as much takes twice the area. Tap, hover or focus a bubble to see the full name and value.

```svelte
<script lang="ts">
  import BubblePacking from './BubblePacking.svelte';
  const data = [
    { id: 'one', label: 'Boot', value: 8, group: 'Hall' },
    { id: 'two', label: 'Mat', value: 4, group: 'Hall' },
    { id: 'three', label: 'Sofa', value: 6, group: 'Den' }
  ];
</script>

<BubblePacking {data} width={400} height={320} />
```

## How It Works (Pseudo-Code)

1. Sort a copy from largest to smallest. Each radius starts at the square root of the value.
2. Try 32 directions from the centre. In each direction, measure how far the new circle must travel to clear every previous circle.
3. Choose the nearest clear position, allowing more room along the longer side of the chart. Leave the earlier circles in place.
4. Centre the whole group and scale every radius and position together to fit.

## State Flow Diagram

Input values and dimensions → positions → circles. Changing the palette only changes the colours.

Focus or point → show details. Enter, Space or a tap → choose the item. Escape → hide details.

## Props Reference

| Prop | Default | Purpose |
| --- | --- | --- |
| data | required | List of items with unique id, label, value and optional group and color |
| width, height | 600 each | Chart dimensions before scaling |
| colorScheme | ten colours | One colour per group in input order. An explicit item color wins. |
| showLabels | true | Print short names inside larger bubbles |
| onBubbleClick | optional | Receives the selected item |
| onBubbleHover | optional | Receives the active item or null when cleared |
| tooltipFormatter | optional | Returns plain text for the item |
| class | empty | Extra wrapper class |

## Moving an existing chart

| Previous setting | Now |
| --- | --- |
| useForce | Remove it. Placement is deterministic and uses no simulation. |
| padding | The gap scales with the chart at five per cent of the largest radius. |
| labelThreshold | Labels appear at a radius of 20 units. Use showLabels to hide all of them. |
| Second tap to select | A single tap now selects the item and displays its value. |

## Edge Cases

Zero, negative and non-finite values have no circle. Repeated labels need distinct ids. For automatic black or white text, use six-digit hex colours. Other CSS colours get white text. Include a written list for small targets. Each bubble checks the ones already placed, so group large datasets before drawing them.

## Dependencies

Svelte 5 only.

## File Structure

Copy BubblePacking.svelte beside the page that imports it.
