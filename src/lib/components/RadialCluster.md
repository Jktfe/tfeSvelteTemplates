# RadialCluster

## What Does It Do? (Plain English)

Draw a family tree with the root in the middle and the leaves around the rim. Try a small branch first.

```svelte
<script lang="ts">
  import RadialCluster from './RadialCluster.svelte';
  const tree = { name: 'Food', children: [{ name: 'Pickle' }, { name: 'Crumpet' }] };
</script>

<RadialCluster data={tree} width={420} height={420} rotateLabels={false} />
```

## How It Works (Pseudo-Code)

Walk the tree once. Give each leaf the next slot around the rim. Give a parent the average slot of its children. Convert slots to angles and draw each curve halfway between the two rings before bending towards the child.

## State Flow Diagram

Tree → slots and depths → visible nodes → curves, dots and labels.

Tab to a dot or tap it to see its depth and child count. Escape closes the details. The depth buttons appear only for trees with two or more levels below the root.

## Props Reference

| Prop | Default | Purpose |
| --- | --- | --- |
| data | required | A name and optional children of the same shape |
| width, height | 800 each | SVG dimensions before scaling to fit |
| showLabels | true | Show names |
| rotateLabels | true | Align names with their spokes |
| class | empty | Add a class to the wrapper |

## Moving an existing chart

Set custom properties on the parent, for example `style="--cluster-leaf: teal; --rc-radius: 4px"`.

| Previous setting | Now |
| --- | --- |
| innerRadius, outerRadius, separation | The root is centred, with a 70-unit label margin and equal spacing for leaves. |
| nodeColorParent, nodeColorLeaf, nodeRadius | --cluster-parent, --cluster-leaf, --rc-radius (include px) |
| linkColor, linkOpacity, linkWidth | --cluster-link, --rc-opacity, --rc-width |
| fontSize, labelColor, fontFamily | --rc-size (include px), --cluster-label, inherited font family |
| RadialClusterLayoutNode | Internal layout. Use RadialClusterNode for input. |

## Edge Cases

A root on its own sits in the centre. Names may repeat. Values do not affect spacing. Long names and dense trees can collide, so offer a branch picker or shorter names for small screens.

## Dependencies

Svelte 5.25 or later. No chart package.

## File Structure

Copy RadialCluster.svelte beside the page that imports it.
