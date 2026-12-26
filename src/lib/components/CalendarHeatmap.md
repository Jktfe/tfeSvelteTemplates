# CalendarHeatmap

## What Does It Do? (Plain English)

Each day has a colour. Darker green in the light theme means a higher count. Choose any day to read its date and value underneath.

On a touch screen or in a narrow column you get one month at a time. The small number is the day, the bold number is the count, and a dash means nobody recorded a value. The colour strip uses the same scale in every month.

## How It Works (Pseudo-Code)

```
Look up each count by its YYYY-MM-DD date.
Walk through local dates from the first day to the last, including both.
For each day, remember the week, weekday, colour and text.
Place the same buttons in weeks or in a single month using CSS.
```

Weeks start on Monday. Touch screens with a coarse primary pointer always get the month view. Otherwise the container decides which view fits. From 46rem wide, ranges spanning 8 to 54 week columns show the overview. Shorter or longer ranges keep the month view. The latest month opens first.

## Using the keyboard

Tab enters the dates once. Arrows follow the layout. In the year view, Right moves one week ahead and Down advances one day. In the month view, Right advances one day and Down advances one week. Home and End move to the ends of the entire range. Enter or Space chooses a recorded day.

Previous and Next month remember your preferred day. From 31 January, Next takes you to the last day of February and then 31 March. Navigation stops at the range boundaries, even if some months have no records.

## State Flow Diagram

```
Daily counts → one colour scale → calendar buttons
Focus or tap → selected day → persistent reading
Hover → temporary reading → leave to restore the selection
```

## Props Reference

| Prop | Default | Purpose |
| --- | --- | --- |
| `data` | Supply an array | Each record has a date such as `'2026-06-20'` and a non-negative numeric `value`. |
| `startDate`, `endDate` | 365 days ending today | Local Date objects, both included. Use `new Date(2026, 5, 20)` for 20 June. Months start at zero. |
| `colorLow`, `colorHigh` | Grey and green | CSS colours at the ends of the scale. |
| `levels` | 5 | Number of shades, limited to 2–10. |
| `showLegend` | true | Show the colour key. |
| `showWeekLabels` | true | Show weekday names. |
| `showMonthLabels` | true | Show month names above the year. The month navigation always names its month. |
| `tooltipFormatter` | Date and contribution count | Return text for a recorded date and count. Include both in the text since it also names the button. |
| `onCellClick` | Unset | Receives the date string and count when a recorded day is activated. |
| `class` | Unset | Extra class on the container. |

## Moving From the Old Version

| Before | Now |
| --- | --- |
| `cellSize` and `cellGap` | Give the container the available width. The month buttons are at least 48px tall. |
| Default reading | A date and number such as 30 Jan 2026: 3. Add your own units with the formatter. |
| Floating tooltip on mouse hover | The text stays below the calendar. Your formatter still works. |
| Missing dates counted as zero | Send an explicit zero for a quiet day. Omit the record for an unknown day. |
| Default range of 366 dates | Exactly 365 dates including today. Pass both boundaries for a full leap year. |

## Edge Cases

A missing day has stripes, says “No data” and does not call the selection callback. A recorded zero uses the lowest shade and can be selected. Duplicate dates use the last entry. A reversed range shows a message.

When you leave out `endDate`, the browser supplies today’s date on mount. For a calendar that works before JavaScript loads, pass an explicit end date.

The scale uses the largest value supplied across all months. Send only the records you want included in that scale. Dates advance by local calendar day, including when the clocks change. Avoid parsing date-only strings as UTC instants for local boundaries.

## Dependencies

Svelte 5 only. Uses CSS container queries, grid, `light-dark()` and `color-mix()`.

## File Structure

```
src/lib/components/CalendarHeatmap.svelte
src/lib/components/CalendarHeatmap.test.ts
src/routes/calendarheatmap/+page.svelte
tests/calendarheatmap.spec.ts
```
