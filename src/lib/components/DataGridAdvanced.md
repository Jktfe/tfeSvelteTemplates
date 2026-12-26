# DataGridAdvanced

## What Does It Do? (Plain English)

DataGridAdvanced is a table for thousands of rows, and people can change what's in it. They can also search, sort, tick rows, delete them, and download them as a spreadsheet.

Press a cell twice to change it, or press Enter on it. Your page saves the change. If that fails, the cell goes back to how it was, and the table says why.

**Which table do I need?** The same columns work in both, so you can start with Basic and change later.

| | DataGridBasic | DataGridAdvanced |
|---|---|---|
| **How many rows?** | Up to about 2,000 | 10,000 is comfortable |
| **What can people do?** | Read, search and sort | Edit, tick, delete and download rows too |
| **On a phone?** | Each row becomes a card | It stays a table, and scrolls sideways |
| **What do I install?** | Nothing | `@svar-ui/svelte-grid` |

## How It Works (Pseudo-Code)

```
give SVAR Grid the rows, and what it needs to know about each column

when someone types in the search box:
  tell SVAR which rows match

when someone changes a cell:
  if it should be a number and isn't: say so, and stop
  show the new value straight away
  ask your page to save it
  if that fails: put the old value back, and say why

when someone deletes the ticked rows:
  ask if they're sure
  ask your page to delete them
  if that works: take them off the screen
```

## The Core Concept: Only Draw What You Can See

Ten thousand rows of six cells is sixty thousand boxes, and a browser would struggle to draw them all. But you can only see about twelve rows at a time.

So SVAR Grid draws those, with a few spare, inside a space as tall as the whole list. As you scroll, it swaps in the next ones. It's a lot of careful work, and that's why we use a library here and nowhere else in the DataGrid family.

**SVAR looks after the rows once it has them.** An older version of this component kept a second copy and sent the whole list back after every change. That made SVAR forget how you'd sorted it. Now we only tell it what's different.

We timed it with 10,000 rows, on a laptop slowed down four times to be more like a cheap phone. Sorting takes less than a tenth of a second. The first key in the search box takes about 0.4 seconds, as it works out the words in every row. After that, it remembers them, and each key takes less than 0.04.

## A Small One to Start With

First, install the library that draws the rows:

```bash
npm install @svar-ui/svelte-grid
```

Then paste this into a page. Room 13 won't let you change its guest.

```svelte
<script lang="ts">
  import DataGridAdvanced, { type DataGridAdvancedColumn } from '#lib/components/DataGridAdvanced.svelte';

  const guests = [
    { id: 1, name: 'Ada Ash', room: 12, arrived: '2026-06-20' },
    { id: 2, name: 'Rosa Crumb', room: 13, arrived: '1702-04-03' }
  ];

  const columns: DataGridAdvancedColumn[] = [
    { id: 'name', header: 'Guest' },
    { id: 'room', header: 'Room', type: 'number' },
    { id: 'arrived', header: 'Arrived', type: 'date' }
  ];
</script>

<DataGridAdvanced
  data={guests}
  {columns}
  label="Guests"
  height="300px"
  editable
  onCellEdit={({ row, previousValue }) => {
    if (row.id === 2) throw new Error(`It’s still ${previousValue}. It always has been.`);
  }}
/>
```

## Saving a Change

```svelte
<DataGridAdvanced
  {data}
  {columns}
  editable
  onCellEdit={async ({ id, column, value }) => {
    const answer = await fetch(`/api/guests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [column]: value })
    });
    if (!answer.ok) throw new Error('The server said no.');
  }}
/>
```

- **Each row sends one change at a time.** If somebody changes a row again before you've answered, `onCellEdit` isn't called for the new change until you have. So the answers can't come back in the wrong order.
- **Throw an error, and the cell goes back** to the last value that was really saved. That's also what `previousValue` holds. Your error's message is shown above the table until they change something else, so write it for people to read.
- **Return anything else that changed,** such as `{ total: 90 }`, and the row shows it.
- **Check it on your server too.** Anybody can send your server anything, whether or not they use this table.
- **Your own `data` never changes.** The table keeps a copy.

## State Flow Diagram

```
┌──────────┐ press twice, or Enter  ┌──────────┐
│ reading  │ ─────────────────────► │ editing  │
│ a cell   │ ◄───────────────────── │ a cell   │
└──────────┘         Escape         └────┬─────┘
     ▲                                   │ Enter, or press elsewhere
     │ saved: keep it                    ▼
     │ failed: put it back          ┌──────────┐
     └───────────────────────────── │ saving   │
                                    └──────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `data` | `T[]` | required | The rows. Every one needs an `id` of its own. |
| `columns` | `DataGridAdvancedColumn[]` | required | The columns, from left to right. |
| `label` | `string` | `'Table'` | What the table is about. Screen readers say it. |
| `height` | `string` | `'600px'` | How tall it is, with the search box. |
| `searchable` | `boolean` | `true` | Whether there's a search box. |
| `editable` | `boolean` | `false` | Lets people change cells. |
| `selectable` | `boolean` | `false` | Adds a column of boxes to tick. |
| `exportable` | `boolean` | `false` | Adds a button that downloads the rows people can see. |
| `filename` | `string` | `'data'` | What to call the download. |
| `onCellEdit` | `(edit) => void \| Partial<T> \| Promise` | none | Save a change here. |
| `onDelete` | `(ids) => void \| Promise` | none | Delete the ticked rows here. It needs `selectable`. |
| `onSelectionChange` | `(ids) => void` | none | Called with the ids of the ticked rows. |

**Each column has** everything a DataGridBasic column has (`id`, `header`, `type`, `formatter` and `sortable`), and can also have:

| Part | Type | Description |
|------|------|-------------|
| `editable` | `boolean` | `false` stops people changing this column. |
| `options` | `string[]` | The only things people can choose from. |
| `width` | `number` | In pixels. Leave it out, and the column shares the room that's left. |
| `cellClass` | `(value, row) => string` | A CSS class for each cell. Write its styles in your app's global CSS. |

To change the colour, set `--grid-color` on whatever the table is inside.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| No `columns` | `columns` is needed. It used to guess, and often guessed wrong. |
| `ariaLabel`, `searchLabel`, `searchPlaceholder` | `label`, which does all three jobs. |
| `exportFilename`, with the date on the end | `filename`, with nothing on the end. |
| `theme="willowDark"` | Put `data-theme="dark"` on anything outside it. It follows your page by itself. |
| `type: 'select'` | Just `options`. |
| `type: 'email'` or `'tel'` | Leave out `type`. |
| `width: 'auto'` | Leave out `width`. |
| `rowHeight`, `confirmDelete`, `onError` | Gone. For your own error handling, use `onCellEdit` and `onDelete`. |
| Ctrl-click to choose several rows | Tick them. Phones have no Ctrl key, and Ctrl-click opens a menu on a Mac. |
| `--dga-accent` and the other colours | `--grid-color` |
| `DataGridColumn` and other types from `$lib/types` | Types from the component's own file, such as `DataGridAdvancedColumn`. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Someone changes a cell twice, and the first save fails | The newer change stays. If that fails too, the cell goes back to the last value that was really saved. |
| Someone turns their phone, or makes the window narrower | Columns only stay put while the table is wider than 600px. Sorting, ticks and changes are all kept. |
| Someone opens a cell and changes nothing | Nothing is saved. |
| Someone types "£1,250" in a number column | It's saved as `1250`. |
| Your page passes new `data` | The table shows it and searches it again, but forgets the sorting. |
| Some words start with `=`, `+`, `-` or `@` | The download puts a `'` in front, so that Excel shows them and doesn't run them. It does the same after a semicolon or a new line. Numbers are left alone. |
| JavaScript is off or late | There's an empty space of the right size, as SVAR needs a browser. |
| Someone uses a screen reader | Headings and cells are read out, but SVAR says how many rows are drawn, and not how many there are. |

## Dependencies

- `@svar-ui/svelte-grid` draws the rows, and moves around them with the arrow keys.

Its theme usually downloads fonts and arrows from SVAR's website for everybody who opens your page. We turn that off and draw our own arrows.

## File Structure

```
src/lib/components/DataGridAdvanced.svelte    the component
src/lib/components/DataGridAdvanced.md        this guide
src/lib/components/DataGridAdvanced.test.ts   unit tests
src/routes/datagrid/+page.svelte              the demo, with all three DataGrid components
src/routes/datagrid/guests.ts                 the hotel's 10,000 guests
src/routes/datagrid/api/+server.ts            how our own page saves a change
tests/datagridadvanced.spec.ts                browser tests
tests/datagrid-days.spec.ts                   checks that a day is the same day everywhere
```
