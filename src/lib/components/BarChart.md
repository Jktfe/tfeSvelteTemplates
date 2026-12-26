# BarChart

## What Does It Do? (Plain English)

It compares numbers. Each category is a column, such as a day, and each series is a colour, such as a cat. The bars stand side by side, or pile up if you'd like to compare totals.

Hover over a column, tap it, or reach it with Tab, and it shows its full name and all its numbers.

**Think of it like:** the chart a spreadsheet makes for you, in one file that you can read.

## How It Works (Pseudo-Code)

```
FOR each category:
  look up a number for each series, by name

find the lowest and highest numbers, and always include 0
pick a round step that gives about five lines

FOR each number:
  draw a <div> whose height is number / range, as a percentage
```

That's all the arithmetic there is. CSS shares out the width, so nothing measures the page.

## Values Have Names

```ts
const series = [
	{ name: 'Pickle', colour: '#0d9488' },
	{ name: 'Toast', colour: '#d9622b' }
];
const categories = [
	{ label: 'Mon', values: { Pickle: 3, Toast: 5 } },
	{ label: 'Tue', values: { Toast: 2, Pickle: 7 } } // Any order is fine.
];
```

If a name in `values` doesn't match a series, you'll see a warning in the browser's console while you're developing. It's usually a spelling mistake.

## Numbers That Fit

A number that's cut in half is worse than none: "£1,250,000" could look like "250,0". So they all show, or none do.

CSS decides that on its own. Each number sits in a box one line tall, after an empty first item. If the number is too wide it drops to a second line, and the box hides that. Every number also takes up as much room as the longest one, so they agree with each other.

In a stack, a number also hides if its piece is too short for it. Every number is always in the tip and the table.

## Coming From the Old Version

| Before | Now |
| --- | --- |
| `values: [3, 5]` | `values: { Pickle: 3, Toast: 5 }` |
| `mode="stacked"` | `stacked` |
| `title` | `ariaLabel`, like our other charts |
| `valueFormat` | `format`. It now writes 1,250,000 unless you change it. |
| `height`, for the whole chart | `height`, for the bars only. Add about 45 pixels for the rest. |
| `showValueLabels` | Gone. Numbers show when they fit. |
| `showLegend` | Gone. It shows when there are two or more series. |
| `yTickCount` | Gone. There are always about five lines. |
| `niceScale`, `computeRawMax` | Gone. The chart works this out in a few lines. |
| `--bc-surface`, `--bc-text` and the rest | `--paper`, `--quiet` and the others under Theming |

## State Flow Diagram

There's no state to keep. CSS shows the tip:

```
 [ just the bars ] ── hover, tap or Tab ──▶ [ tip for that column ]
         ▲                                        │
         └────── move away, or tap elsewhere ─────┘
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `categories` | `BarCategory[]` | required | The columns. Each has a `label`, and `values` with a number for each series, by name. |
| `series` | `BarSeries[]` | required | What each colour stands for: a `name` and a `colour`. |
| `ariaLabel` | `string` | `'Bar chart'` | What the chart shows. Screen readers say it. |
| `stacked` | `boolean` | `false` | Piles the bars up, to compare totals. |
| `height` | `number` | `260` | How tall the space for the bars is, in pixels. |
| `format` | `(n: number) => string` | `1,250,000` | Changes how numbers are written. |

## Edge Cases

| Situation | What happens |
| --- | --- |
| A number is below zero | Its bar hangs below the line. |
| A number is below zero, and the bars are stacked | It isn't drawn, as a stack can only go up. It's still in the tip and the table, and there's a warning while you're developing. |
| A number is missing, `null` or `NaN` | It has no bar, and shows as "—". |
| `categories` is empty | The lines show, and hold the space until your numbers arrive. |
| There are many columns on a small phone | Each keeps enough room to tap, and the bars scroll sideways. The numbers beside the lines stay put. Nothing says there's more to see if the last bar happens to stop right at the edge, so you may like to mention it. |
| A name is too long | It's cut short with "…". The tip has all of it. |
| Two series share a name | Please don't. They'd share the same numbers, and Svelte stops with an error. |
| Somebody uses a screen reader | Each column reads its name and numbers once. There's also a table. |
| JavaScript is off, or still loading | Everything works, including the tip. |
| Someone has asked for less motion | The bars don't grow. |

## Theming

It follows `data-theme` on the page or a section, and the system setting when there is neither. Set any of these on `body .bar-chart.bar-chart`: `--paper` (the background), `--ink` (numbers), `--quiet` (names), `--line`, `--axis` and `--highlight`. See [Theming](../../../docs/THEMING.md).

Your bar colours stay just as you give them, so pick ones that show up on light and dark. `light-dark(…)` works too.

## Dependencies

None.

## File Structure

```
src/lib/components/BarChart.svelte     the chart
src/lib/components/BarChart.md         this guide
src/lib/components/BarChart.test.ts    checks the numbers, names and warnings
tests/barchart.spec.ts                 checks it in real browsers
```
