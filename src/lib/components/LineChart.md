# LineChart

## What Does It Do? (Plain English)

Compare readings across a shared set of categories. Move the pointer or use Left and Right to compare lines. Home and End jump to the first and last readings. Tap to hold a reading, then tap again, tap outside or press Escape to release it.

**The horizontal axis uses equal spacing.** Values 1, 2 and 10 occupy three consecutive slots. For a daily record from Monday to Friday, include Wednesday and Thursday even if nobody took readings. Use `y: null` for those days. For irregular time intervals that need proportional spacing, use a continuous time scale elsewhere.

```svelte
<script lang="ts">
  import LineChart from './LineChart.svelte';

  const series = [
    { name: 'Cups of tea', colour: '#248eb6', points: [
      { x: 8, y: 1 }, { x: 9, y: 3 }, { x: 10, y: null },
      { x: 11, y: 7 }, { x: 12, y: 9 }
    ] }
  ];
</script>

<LineChart {series} formatX={hour => hour + ':00'} />
```

## How It Works (Pseudo-Code)

1. Sort all distinct X values. Each column holds one reading per series.
2. Find the lowest and highest readings. For positive data the vertical axis starts at zero. Negative-only data uses its own range. A flat series gets padding on both sides. Grid lines use round steps such as 1, 2 or 5.
3. Start a new stroke after a missing reading. Keep isolated points visible, even with dots turned off.
4. On wide plots, label the ends directly when short names fit and the lines finish far enough apart. Otherwise use the legend. The four stroke patterns repeat after four lines.
5. Print fewer X labels on small screens. The readout and the table retain every column.

## State Flow Diagram

    Series → sorted columns → paths, labels and table
    Pointer or keyboard → column index → crosshair, values and announcement

## Props Reference

| Prop         | Type                     | Default          | Description                                                        |
| ------------ | ------------------------ | ---------------- | ------------------------------------------------------------------ |
| `series`     | `LineSeries[]`           | `[]`             | Array of `{ name, colour, points: { x, y }[] }`.                   |
| `height`     | `number`                 | `320`            | Plot height in px. Width is responsive to the container.           |
| `xLabel`     | `string`                 | `''`             | Title rendered beneath the X axis (also the table's X header).     |
| `yLabel`     | `string`                 | `''`             | Title rendered rotated beside the Y axis.                          |
| `yTicks`     | `number`                 | `5`              | Target number of Y gridlines; the nice-scale picks the real count. |
| `showDots`   | `boolean`                | `true`           | Draw a marker at each data point.                                  |
| `showLegend` | `boolean`                | `true`           | Show names at the ends or in a patterned legend.                     |
| `formatX`    | `(x: number) => string`  | `String`         | Formats X tick + tooltip labels.                                   |
| `formatY`    | `(y: number) => string`  | compact (`12k`)  | Formats Y tick + tooltip values.                                   |
| `ariaLabel`  | `string`                 | auto-generated   | Accessible name for the interactive plot + table caption.               |
| `class`      | `string`                 | `''`             | Extra class on the wrapper.                                        |

`LineSeries` and `LinePoint` describe the data in the component:

```ts
interface LinePoint { x: number; y: number | null; }
interface LineSeries { name: string; colour: string; points: LinePoint[]; }
```

## Edge Cases

Use one reading per X value within each series. If a value repeats, the last entry wins. A missing reading in a shared column now breaks the line and shows a dash in the table. Earlier versions joined the points on either side. An empty chart never adds a Tab stop.

The default formatter rounds to two decimal places and abbreviates thousands and millions. Pass `formatY` for small fractions or exact units.

## Dependencies

Svelte 5. No extra files or packages.

## Theming

The chart follows the system or the nearest supported light or dark theme. Choose series colours that stand out on both backgrounds.

## File Structure

Copy LineChart.svelte. LineChart.test.ts checks the data and keyboard behaviour. The browser tests in tests/linechart.spec.ts cover taps and labels.
