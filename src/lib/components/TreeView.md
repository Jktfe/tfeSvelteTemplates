# TreeView

## What Does It Do? (Plain English)

Open a branch to see what’s inside. Add checkboxes to tick a single item or everything below a branch, even when it’s closed. A dash means only some items are ticked.

```svelte
<script lang="ts">
  import TreeView from './TreeView.svelte';

  const nodes = [{ id: 'bag', label: 'Hand luggage', children: [
    { id: 'ticket', label: 'Ticket' },
    { id: 'passport', label: 'Passport' }
  ] }];
  let selected = $state(new Set(['ticket']));
</script>

<TreeView {nodes} checkboxes bind:selected defaultExpandAll label="Packing list" />
```

## How It Works (Pseudo-Code)

1. Visit every item in order. Add a row only if all its parents are open.
2. Record each leaf ID once. A branch covers a consecutive run of those IDs.
3. Count the ticks while returning from each branch. Zero, some or all give the three checkbox states.
4. Clicking a partial branch ticks the rest. Clicking a full branch clears it.

## State Flow Diagram

    Nodes + expanded IDs → visible rows → arrow keys and focus
    Selected leaf IDs → counts per branch → empty, mixed or checked

## Keyboard and touch

Tab enters the tree once. Up and Down move between visible rows. Right opens a branch or enters it. Left closes it or moves up to its parent. Home and End jump to the first and last rows. Type a letter to find the next visible name starting with it.

Enter or Space works like tapping the label. With checkboxes, use the arrow beside the label to expand without changing ticks. Each focused row exposes its level, position among siblings and checked state. A closed branch takes focus if it hides the focused item. Removing a row gives focus to a surviving neighbour.

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `nodes` | `TreeNode[]` | `[]` | Hierarchical data: `{ id, label, children? }` |
| `checkboxes` | `boolean` | `false` | Show tri-state checkboxes that cascade and bubble |
| `expanded` | `Set<string>` (bindable) | `new Set()` | IDs of currently open branches |
| `selected` | `Set<string>` (bindable) | `new Set()` | IDs of **checked leaf** nodes (parents are derived) |
| `defaultExpandAll` | `boolean` | `false` | Opens only the branches present at the start. If nodes arrive later, set `expanded` to the IDs you want open. |
| `label` | `string` | `'Tree'` | `aria-label` for the tree container |
| `onselect` | `(id: string, state: boolean) => void` | `undefined` | Reports the new tick state or a plain leaf choice (true) |

## Moving from the previous version

| Before | Now |
| --- | --- |
| Opening a branch could also fire `onselect`. | Use `bind:expanded` to track open branches. Only choosing a leaf in a plain tree or changing ticks fires `onselect`. |
| Initial expansion waited for JavaScript. | `defaultExpandAll` opens the supplied branches during server rendering. For data loaded later, supply the expanded IDs with it. |

## Edge Cases

Give every node a unique, stable ID across the whole tree. An empty child list makes a leaf. Supply a new set when changing a binding from outside the tree. An initial non-empty expanded set takes precedence over defaultExpandAll.

## Theming

The component follows the system palette and light or dark data-theme attributes. Indentation is capped so long names wrap even on narrow screens.

## Dependencies

Svelte 5. No extra packages.

## File Structure

Copy TreeView.svelte. TreeView.svelte.test.ts covers state and focus. The browser checks in tests/treeview.spec.ts cover the packing list and touch targets.
