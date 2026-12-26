# DataGridFilters

## What Does It Do? (Plain English)

DataGridFilters is a panel of filters for a table of staff. People tick departments and statuses, slide a range of salaries, and choose when somebody was hired.

It doesn't filter anything itself. It tells your page what people asked for, and your page decides which rows to show. So it works with DataGridBasic, DataGridAdvanced, or a search on your server.

**Is your table about something else?** Change these places in the file, and nothing else:

1. `DataGridFilterValues`, at the top: the answers your page gets.
2. `everyone`: what each answer is before anybody chooses.
3. `inUse`: how to tell that each filter is being used.
4. The `<fieldset>`s: there's one for each filter.
5. `setLowest`, `setHighest` and `money`, which are about salaries in pounds.

## How It Works (Pseudo-Code)

```
when the page loads, and each time a filter changes:
  count the filters in use
  give the page a copy of them all

when someone moves one slider past the other:
  push the other one along

when a slider is at its end:
  that end has no limit

when someone leaves a date box, and the dates are the wrong way round:
  move the other date to match

when someone presses Clear all:
  put every filter back
  move the keyboard to the title, as the button is about to go
```

## The Core Concept: Your Page Picks The Rows

Each rule is one line on your page. An empty list means that any of them will do:

```svelte
<script lang="ts">
  import DataGridFilters, { type DataGridFilterValues } from '#lib/components/DataGridFilters.svelte';

  const staff = [
    { name: 'Mrs Cold', department: 'Housekeeping', salary: 32000 },
    { name: 'Chef Boyle', department: 'Kitchen', salary: 45000 }
  ];
  let filters = $state<DataGridFilterValues>();

  const found = $derived(
    staff.filter(
      (person) =>
        !filters ||
        ((!filters.departments.length || filters.departments.includes(person.department)) &&
          person.salary >= filters.salaryMin &&
          person.salary <= filters.salaryMax)
    )
  );
</script>

<DataGridFilters departments={['Housekeeping', 'Kitchen']} onFiltersChange={(next) => (filters = next)} />

{#each found as person (person.name)}<p>{person.name}</p>{/each}
```

For the hire dates, keep each one as text, such as `'2026-06-20'`, and compare it with `filters.hireDateFrom` in the same way. A `Date` is a moment, not a day, and turning it into text can give you the day before.

If your server does the picking, wait until people pause before you ask it, or a slider will send dozens of questions.

## Accessibility

- The panel is the browser's own `<details>`. Enter and Space open it, and screen readers say whether it's open.
- Each group has a title that screen readers say, and every box is inside its own label.
- The sliders say pounds, such as "£45,000", or "no limit" at the end.
- "Clear all" works while the panel is closed. It's next to the title and not inside it, as a button in a button confuses screen readers.

## State Flow Diagram

```
┌──────────────┐  tick, slide or choose a date   ┌──────────────┐
│ no filters   │ ──────────────────────────────► │ 1 to 4       │ ──┐
│ in use       │                                 │ in use       │   │ change another
└──────────────┘ ◄────────────────────────────── └──────────────┘ ◄─┘
                   Clear all, or undo each one
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `departments` | `string[]` | `[]` | The departments people can tick. |
| `statuses` | `string[]` | `[]` | The statuses people can tick. |
| `salaryRange` | `{ min: number; max: number }` | `{ min: 30000, max: 150000 }` | The lowest and highest salaries that the sliders reach. |
| `salaryStep` | `number` | `5000` | How far one step of a slider goes. |
| `open` | `boolean` | `false` | Whether the panel is open. You can bind to it. |
| `onFiltersChange` | `(filters: DataGridFilterValues) => void` | none | Gets the filters when the page loads, and each time they change. |

To change the colour, set `--filters-color` on whatever the panel is inside.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `initiallyExpanded` | `open` |
| With no salary chosen, your page got the two ends of the range | It gets `-Infinity` and `Infinity`. |
| "Clear all" left the keyboard nowhere | It goes to the title. |
| `--dgf-accent` and the other colours | `--filters-color` |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Someone scrolls the page with a finger that lands on a slider | The page scrolls, and the slider goes back to where it was. |
| Someone types a first date that's after the last one | When they leave the box, the other date moves to match. |
| There are no departments or statuses | That group isn't shown. |
| Somebody earns more than the sliders reach | They're shown, as a slider at its end means "no limit". |
| You send the filters to a server as JSON | JSON has no `Infinity`, so a salary with no limit arrives as `null`. |
| `salaryRange` changes later | The filters stay as they are, and "no limit" is still no limit. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/DataGridFilters.svelte    the component
src/lib/components/DataGridFilters.md        this guide
src/lib/components/DataGridFilters.test.ts   unit tests
src/routes/datagrid/+page.svelte             the demo, with both tables
tests/datagridfilters.spec.ts                browser tests
```
