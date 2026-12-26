# DateRangePicker

## What Does It Do? (Plain English)

DateRangePicker shows two months, to choose a first day and a last day. It suits holidays, hotel rooms and visits from Grandma.

After the first day, the days light up as you point at them, so you can see what you're about to choose.

## How It Works (Pseudo-Code)

```
when someone chooses a day:
  if there's a first day but no last day, and this isn't before it:
    this is the last day
  otherwise:
    start again, with this as the first day

when someone points at a day, or moves the keyboard to it:
  if there's a first day but no last day:
    light up every day up to this one
```

## The Core Concept: Days Are Text

A day is kept as text, such as `'2026-06-15'`. Written like that, with the year first, days sort like words in a dictionary. So `day > min` really does mean "after the first day allowed".

It also avoids a famous trap. A `Date` in JavaScript is a moment, with a time and a time zone, so a birthday can move to the day before in another country. Text can't.

There's a little arithmetic to do, such as adding a day. That happens in UTC, where no clocks change and every day has 24 hours.

## Accessibility

- Each month is a real table, and its title says which month it is.
- Tab stops at one day, not all 60. Arrow keys do the rest, and bring in the next month when they need it.

| Key | What it does |
|-----|--------------|
| Arrow keys | A day or a week |
| Home, End | The start or end of the week |
| Page Up, Page Down | A month |
| Enter, Space | Chooses the day |

- Screen readers hear each day in full, whether it's the first or last ("pressed"), and whether it's one of the chosen days ("selected").

## State Flow Diagram

```
┌──────────────┐  choose a day   ┌──────────────┐  a day before it
│ nothing      │ ──────────────► │ a first day  │ ──┐
│ chosen       │                 │              │ ◄─┘ starts again
└──────────────┘                 └──────┬───────┘
                                        │  ▲
          the same day, or a later one  │  │  any day starts again
                                        ▼  │
                                 ┌──────────────┐
                                 │ first and    │
                                 │ last days    │
                                 └──────────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `DateRange` | nothing chosen | The `start` and `end`, such as `'2026-06-15'`, or `null`. Use `bind:value`. |
| `label` | `string` | `'Dates'` | What the days are for, for screen readers. |
| `name` | `string` | — | What to call the days in a form. With `name="stay"`, they're sent as `stay-start` and `stay-end`. |
| `min`, `max` | `string` | no limit | The first and last days people can choose. |
| `locale` | `string` | `'en-GB'` | The language, and where the week starts. |

To change the colour, set `--date-color` on whatever the picker is inside.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `initialMonth` | Gone. It opens at the first day chosen, or today, or the nearest day allowed. |
| `weekStartsOn` | `locale`. `'en-GB'` starts on Monday, and `'en-US'` on Sunday. |
| `min={null}`, `max={null}` | Leave them out. |
| Days from other months filled the gaps, so some days were there twice | The gaps are empty. |
| Every day was a stop for Tab | One is. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| The first and last days are the same | That's fine, and counts as one day. |
| `end` is `null` | People are still choosing. Wait for both before you use them. |
| The two months don't fit side by side | One goes above the other. |
| It's in a form, with only the first day chosen | Only the first day is sent. Check for both on your server. |
| A form is reset | It goes back to the days it started with, and the month they're in. |
| Someone holds Enter a moment too long | It chooses one day, not both. |
| High-contrast mode | The chosen days are filled in, and today has a line round it. |
| `value` changes to another month from outside | The days change, but the calendar stays where it is. |
| Your server is in another time zone | The ring round today can be a day out when the page first loads. |
| The page's language isn't English | Set `locale`. Months, days and the start of the week all change. The words for the month arrows stay in English. |
| The language usually has a calendar of its own, such as Thai, Persian or Saudi Arabic | The words still use the same calendar as `value`, so Thai says 2026, and not 2569. |
| The page reads from right to left | So does the calendar. The Left arrow key still goes left, which is a day later. |
| The browser doesn't know when the week starts | It starts on Monday. |
| Page Down on 31 January | It goes to the last day of February. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/DateRangePicker.svelte    the component
src/lib/components/DateRangePicker.md        this guide
src/lib/components/DateRangePicker.test.ts   unit tests
src/routes/daterangepicker/+page.svelte      the demo
tests/datepickers.spec.ts                    browser tests
```
