# DatePicker

## What Does It Do? (Plain English)

DatePicker is a button that opens a calendar. People choose a day, the calendar closes, and the button shows the day.

**The browser has one too:** `<input type="date">`. It's less to look after, and it's very good on phones. Use this one when it has to match your page, or look the same for everybody.

## How It Works (Pseudo-Code)

```
when someone presses the button:
  start from the chosen day, or today
  open the calendar, and put the keyboard on that day

when someone presses an arrow key:
  move by a day or a week, but never past the first or last day allowed
  show that day's month, and put the keyboard on it

when someone chooses a day:
  keep it, close the calendar, and go back to the button
```

## The Core Concept: Days Are Text

A day is kept as text, such as `'2026-06-15'`. Written like that, with the year first, days sort like words in a dictionary. So `day > min` really does mean "after the first day allowed".

It also avoids a famous trap. A `Date` in JavaScript is a moment, with a time and a time zone, so a birthday can move to the day before in another country. Text can't.

There's a little arithmetic to do, such as adding a day. That happens in UTC, where no clocks change and every day has 24 hours.

## Accessibility

- The calendar is a real table in a real dialog. The browser keeps the keyboard inside it, closes it with Escape, and puts it on top of everything.
- Tab stops at one day, not all 42. Arrow keys do the rest.

| Key | What it does |
|-----|--------------|
| Arrow keys | A day or a week |
| Home, End | The start or end of the week |
| Page Up, Page Down | A month |
| Enter, Space | Chooses the day |
| Escape | Closes the calendar |

- Screen readers hear the label and the day on the button, such as "Dentist: 15 June 2026". In the calendar, they hear each day in full.

## State Flow Diagram

```
┌────────┐  press the button   ┌────────┐ ──┐
│ closed │ ──────────────────► │  open  │   │ arrow keys
└────────┘                     └────────┘ ◄─┘
     ▲                             │
     ├── choose a day (keeps it) ──┤
     └── Escape, or click outside ─┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `string` | `''` | The chosen day, such as `'2026-06-15'`. Use `bind:value`. |
| `label` | `string` | `'Date'` | What the day is for. Screen readers say it before the day. |
| `name` | `string` | — | What to call the day in a form. It's sent as `2026-06-15`, just like the browser's own date box. |
| `placeholder` | `string` | `'Choose a day'` | What the button says before a day is chosen. |
| `min`, `max` | `string` | no limit | The first and last days people can choose. |
| `locale` | `string` | `'en-GB'` | The language, and where the week starts. |
| `disabled` | `boolean` | `false` | Stops the button from opening the calendar. |

To change the colour, set `--date-color` on whatever the picker is inside.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `today` | Gone. It looks at the clock when the calendar opens. |
| `label` replaced what the button says, so screen readers never heard the day | They hear both. |
| The rest of the page still worked while the calendar was open | The calendar has to be closed first. Clicking outside closes it. |
| `--dp-accent` and the other colours | `--date-color` |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| `value` isn't a real day, such as `'2026-02-31'` | It counts as no day. |
| It's in a form | Set `name`. With no day chosen, it sends an empty one. Turned off, it sends nothing. |
| A form is reset | It goes back to the day it started with. |
| Someone holds Enter a moment too long | It opens once, or chooses once. |
| High-contrast mode | The chosen day is filled in, and today has a line round it. |
| `value` is outside `min` and `max` | The button shows it, and the calendar opens at the nearest day allowed. |
| There's no room below the button | The calendar opens above it, or in the middle of the screen. |
| The browser can't put it next to the button | It opens in the middle of the screen. |
| The page's language isn't English | Set `locale`. Months, days and the start of the week all change. The words for the month arrows stay in English. |
| The language usually has a calendar of its own, such as Thai, Persian or Saudi Arabic | The words still use the same calendar as `value`, so Thai says 2026, and not 2569. |
| The page reads from right to left | So does the calendar. The Left arrow key still goes left, which is a day later. |
| The browser doesn't know when the week starts | It starts on Monday. |
| Page Down on 31 January | It goes to the last day of February. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/DatePicker.svelte    the component
src/lib/components/DatePicker.md        this guide
src/lib/components/DatePicker.test.ts   unit tests
src/routes/datepicker/+page.svelte      the demo
tests/datepickers.spec.ts               browser tests
```
