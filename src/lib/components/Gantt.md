# Gantt

## What Does It Do? (Plain English)

Show a plan with one row per job. Bars cover the days a job takes, diamonds mark milestones and arrows show which jobs must finish first. A darker patch shows progress.

The same plan opens as a list in spaces narrower than 600px. Use **Show timeline** or **Show task list** to choose a view. In both views the list includes task names, owners, dates, progress and the names of jobs they depend on. On a wide timeline, only the task and owner are visible in the left column. Switch to the list to read long names or dates.

```svelte
<script lang="ts">
  import Gantt from './Gantt.svelte';

  const tasks = [
    { id: 'shop', name: 'Buy potatoes', start: '2026-12-23', end: '2026-12-23', assignee: 'Kit' },
    { id: 'peel', name: 'Peel potatoes', start: '2026-12-24', end: '2026-12-24', dependencies: ['shop'] }
  ];
</script>

<Gantt {tasks} />
```

## How It Works (Pseudo-Code)

1. Read each date-only string at local midnight. Use the earliest start and latest finish unless a range is supplied.
2. Walk the calendar once for month headings, days and weekends.
3. For each row, multiply its start offset and inclusive duration by the day width. Leave a four-pixel gap at the end of a bar.
4. Look up each predecessor by ID and draw an arrow to the task that depends on it.

## State Flow Diagram

```text
Tasks → Calendar and rows → Task list ↔ Timeline
                                ↓          ↓
                            onTaskClick(task)
```

## Props Reference

| Prop                | Type                                        | Default                | Description                                                              |
|---------------------|---------------------------------------------|------------------------|--------------------------------------------------------------------------|
| `tasks`             | `GanttTask[]`                               | required               | Rows in display order.                                                   |
| `startDate`         | `string \| Date`                            | `min(task.start)`      | Earliest date the chart covers.                                          |
| `endDate`           | `string \| Date`                            | `max(task.end)`        | Latest date the chart covers.                                            |
| `dayWidth`          | `number`                                    | `32`                   | Pixels per day on the timeline.                                          |
| `rowHeight`         | `number`                                    | `36`                   | Pixel height of one task row.                                            |
| `labelWidth`        | `number`                                    | `220`                  | Pixel width of the labels column.                                        |
| `showWeekends`      | `boolean`                                   | `true`                 | Shade Saturdays and Sundays.                                             |
| `showToday`         | `boolean`                                   | `true`                 | Dot and dashed line at today's date.                                   |
| `showDependencies`  | `boolean`                                   | `true`                 | Render finish→start arrows between tasks.                                |
| `showProgress`      | `boolean`                                   | `true`                 | Overlay a darker bar showing percent complete.                           |
| `dateFormat`        | `'short' \| 'long' \| (d: Date) => string`  | `'short'`              | Summary and task dates.                                                |
| `onTaskClick`       | `(task: GanttTask) => void`                 | —                      | Select a list entry, bar or diamond by click, Enter or Space.                  |
| `ariaLabel`         | `string`                                    | `'Gantt chart'`        | Wrapper aria-label, combined with task-count summary.                    |
| `class`             | `string`                                    | `''`                   | Extra classes on the outer container.                                    |

## Edge Cases

- Use unique IDs and valid inclusive date ranges. Use `YYYY-MM-DD` for calendar days. Date objects and timestamps use the viewer’s local day.
- A milestone uses the start date. Set both dates to that day.
- Progress is limited to 0–100. Unknown dependencies show their ID in the list and have no arrow.
- An empty schedule shows “No tasks yet.” The list also works without JavaScript.
- The timeline scrolls horizontally inside its own box. Focus it and use the arrow keys to pan.
- The optional `group` field is carried with the original task. Arrange rows in display order yourself.
- No migration is needed for existing task data. A manual view choice lasts until the component unmounts.

## Theming

The chart follows the system or a parent with `data-theme="light"` or `data-theme="dark"`. Set `--gantt-bg`, `--gantt-labels-bg` and `--gantt-bar` to change its colours. A task’s own `color` takes priority.

## Dependencies

Svelte 5 only. The database example on the demo page is optional.

## File Structure

- `Gantt.svelte` contains the chart, list and task types. Copy this file.
- `Gantt.test.ts` checks layout, dates and selection.
- `tests/gantt.spec.ts` exercises both views in London and New York.
