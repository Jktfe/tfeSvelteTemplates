# DonutChart

## What Does It Do? (Plain English)

The ring is the picture, and the list beside it is the chart. The ring shows at a glance which share is biggest. The list says each name, number and percentage in ordinary text, so anybody can read it, with a mouse or without.

## How It Works (Pseudo-Code)

```
total = every number above zero, added up
for each slice:
  share = its number / total
  draw one circle, and paint only that share of it
  add a row to the list
point at a slice or a row with a mouse: fade the other slices
```

## One Circle for Each Slice

Every slice is the same circle. `pathLength="100"` tells SVG to treat it as 100 long, so a slice with a 40% share is painted for 40 and left blank for 60. `stroke-dashoffset` turns it to start where the last one ended. There are no angles to work out.

A pie is the same circle, half as wide, with a line as thick as the whole circle.

## Awkward Numbers

- Shares are whole percentages that always add up to 100. Three equal slices read 34%, 33% and 33%.
- A share too small to round to 1% reads `<1%`, and still gets a sliver of the ring.
- A number below zero, or not a number, is listed but not drawn. There is a warning while you are developing.
- When everything is zero you see an empty ring.

## State Flow Diagram

```
 [ all slices bright ] ── mouse over a slice or row ──▶ [ that one bright, the rest faded ]
          ▲                                                        │
          └──────────────────── mouse leaves ──────────────────────┘
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `DonutSlice[]` | required | Each has a `label`, a `value` and a `colour`. |
| `ariaLabel` | `string` | `'Donut chart'` | What the chart shows. Screen readers say it. |
| `pie` | `boolean` | `false` | A solid circle instead of a ring. |
| `centre` | `string` | `''` | A word under the total in the middle of the ring. |
| `format` | `(n: number) => string` | `1,250,000` | Changes how numbers are written. |

## Edge Cases

It reads best with eight slices or fewer. Past about 160, the gaps are longer than the slices and the ring turns into one colour.

| Situation | What happens |
| --- | --- |
| One slice | A whole ring, with no gap in it. |
| Two neighbours the same colour | A thin gap keeps them apart. |
| Two slices with the same name | Both are shown. |
| A long name | It wraps onto more lines. |
| A small space | The list moves under the ring. |
| On a phone | Nothing lights up, as there is nothing hidden to show. |
| JavaScript is off | Everything shows. Only the lighting up is missing. |

## Coming From the Old Version

| Before | Now |
| --- | --- |
| `thickness`, set to half of `size` for a pie | `pie` |
| `size` | Gone. Set `--dial` in CSS; it starts at 220px. |
| `centreLabel` and `centreSub` | The total shows by itself. `centre` is the word under it. |
| `ariaLabel`, which replaced the whole summary | `ariaLabel` names the chart. The list says the rest. |
| `showLegend` | Gone. The list is how you read the chart. |
| `gap` | Gone. There is always a thin one. |
| `--donut-surface`, `--donut-text` and the rest | `--paper`, `--ink`, `--quiet` and `--line` |

## Dependencies

None.

## Theming

It follows `data-theme` on the page or a section, and the system setting when there is neither. Set any of these on `body .donut.donut`: `--paper` (the background), `--ink` (names and numbers), `--quiet` (percentages), `--line` (the empty ring) and `--dial` (how big the ring is). Your slice colours stay just as you give them. See [Theming](../../../docs/THEMING.md).

## File Structure

```
src/lib/components/DonutChart.svelte   — the chart
src/lib/components/DonutChart.md       — this guide
src/lib/components/DonutChart.test.ts  — the list, sums and awkward numbers
tests/donutchart.spec.ts               checks it in real browsers
src/routes/donutchart/+page.svelte     — the demo
```
