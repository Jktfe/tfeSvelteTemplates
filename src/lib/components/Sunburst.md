# Sunburst

## What Does It Do? (Plain English)

Show a total in rings. Choose a slice to see its children in more detail. Press Back, Escape or the centre arrow to move up one level.

```svelte
<script lang="ts">
  import Sunburst from './Sunburst.svelte';
  const tree = { name: 'Biscuits', children: [
    { name: 'Hall', children: [{ name: 'Boot', value: 8 }, { name: 'Mat', value: 4 }] },
    { name: 'Den', value: 10 }
  ] };
</script>

<Sunburst data={tree} />
```

## How It Works (Pseudo-Code)

Add the leaf values from the bottom up. Divide a full turn between the children, weighted by their totals. Repeat inside each slice for one more level. Each segment supplies both the outline and the position of its name.

## State Flow Diagram

Choose a branch → draw its two nearest rings → focus Back.
Go up → redraw the parent → focus the branch you left.

Tab to hear a name and value. Enter or Space selects the slice. On a leaf, selection shows the value. Reduced motion disables movement between rings.

## Props Reference

| Prop | Default | Purpose |
| --- | --- | --- |
| data | required | Root with a name and optional children. Leaves take a value. |
| width, height | 500 each | Dimensions before scaling down to fit |
| showLabels | true | Show names on wider slices |
| colorScheme | ten colours | Cycle through each set of siblings. A node’s color takes priority. |
| onNodeClick | optional | Receives the selected input node |
| tooltipFormatter | optional | Returns plain text for an input node |
| class | empty | Extra wrapper class |

## Moving an existing chart

| Previous setting | Now |
| --- | --- |
| labelMinAngle | Names appear above ten degrees. Set showLabels to false for a dense chart. |
| animationDuration | Set the --animation-duration CSS property on a parent, including units such as 300ms. |
| SunburstArcNode | Geometry stays internal. Callbacks receive the original SunburstNode. |

## Edge Cases

A missing leaf value counts as one. Zero and negative values take no space. One child gets a complete ring. Repeated names are fine. Replace the tree to reset the view. For long names, include a written list alongside the chart.

## Dependencies

Svelte 5.25 or later. No chart package.

## File Structure

Copy Sunburst.svelte beside the page that imports it.
