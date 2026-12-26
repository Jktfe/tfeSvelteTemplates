# PaintChart

## What Does It Do? (Plain English)

Show a set of named colours. Press a card to copy its hex value. You can also tab to a card and press Enter or Space. If the browser refuses to copy, a field below the chart lets you select the value yourself.

To make a chart of your own, copy the component and replace the names and hex values in the example. Each colour needs a # followed by six hex digits.

## How It Works (Pseudo-Code)

1. Lay out the samples in rows that fit the available space.
2. Compare black and white against each paint and choose the more readable ink.
3. When a card is pressed, ask the browser to copy the exact hex string.
4. Confirm the latest successful copy on its card for 1.8 seconds. Announce it to screen readers too.

## State Flow Diagram

```text
Choose a sample
  ├─ Browser copies the value → Copied → Ready
  └─ Clipboard unavailable → Selectable value → Choose another sample
```

## Props Reference

| Prop | Type | Default |
| --- | --- | --- |
| title | string | A day at the seaside |
| paints | Paint[] | Six seaside colours |

Each Paint has a name and a hex string, for example `{ name: 'Sea Glass', hex: '#ACD6C7' }`. The component also exports the default array as `seaside`.

## Edge Cases

- An empty list shows a short message. A malformed colour stays visible as a disabled card marked “Invalid hex”.
- Long names wrap. People who prefer reduced motion get stationary cards.
- Automatic copying usually needs HTTPS or localhost. The manual field works without clipboard access.

## Dependencies

Svelte 5. The component uses CSS Grid and the browser clipboard. There are no extra packages.

## File Structure

- `PaintChart.svelte` contains the samples, copy behaviour and styles.
- `src/routes/paintchart/+page.svelte` adds the three collections for the demo.

PaintChart replaces TopologyColorGrid. Old page links redirect to the new demo. To migrate an existing palette, expand short colours and include the hash first. For example, change `#abc` to `#aabbcc` and `abcdef` to `#abcdef`. Pass that array as `paints` instead of `swatches`. The new chart reads only `name` and `hex`. It has no 3D or camera controls.
