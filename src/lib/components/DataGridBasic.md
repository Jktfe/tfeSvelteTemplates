# DataGridBasic

## What Does It Do? (Plain English)

DataGridBasic shows a list of things as a table. People can press a heading to sort it, type in a box to search it, and turn the pages if it's long.

On a phone, a wide table is hopeless: you see two columns, and have to drag the rest into view. So when there isn't much room, each row becomes a card, with every heading next to its value.

**Which table do I need?** The same columns work in both, so you can start with Basic and change later.

| | DataGridBasic | DataGridAdvanced |
|---|---|---|
| **How many rows?** | Up to about 2,000 | 10,000 is comfortable |
| **What can people do?** | Read, search and sort | Edit, tick, delete and download rows too |
| **On a phone?** | Each row becomes a card | It stays a table, and scrolls sideways |
| **What do I install?** | Nothing | `@svar-ui/svelte-grid` |

We measured the 2,000, on a laptop slowed down four times to be more like a cheap phone. Each key typed in the search box took about 20 thousandths of a second with 500 rows, 60 with 2,000 and 135 with 5,000. Past 100, typing starts to feel slow.

## How It Works (Pseudo-Code)

```
found  = the rows whose words match the search
sorted = found, in order of the chosen heading
shown  = one page of sorted

when someone presses a heading:
  if it's already sorted that way: turn it round
  go back to the first page

when someone types in the search box:
  go back to the first page
```

## The Core Concept: Words For Searching, Values For Sorting

A salary is stored as `9500`, and people see "£9,500". Which of the two should we use?

- **Searching looks at the words people can see.** Someone who types "£9,500" or "31 Oct" has just read it off the screen.
- **Sorting looks at the value behind the words.** As words, "£10" comes before "£9", and Friday comes before Monday. As values, they're in the order you'd expect.

Text is sorted the way a person would do it, so "Room 9" comes before "Room 10", and capital letters make no difference. Empty cells always go last.

**Write days as text, such as `'2026-06-20'`.** A `Date` is a moment, not a day, and the same moment can be a different day in New York.

## CSS Animation Strategy

Nothing moves. The interesting CSS is the part that makes the cards:

```css
@container (width < 36em) {
  tbody tr { display: block; }
  td::before { content: attr(data-heading) ': '; }
}
```

`@container` asks how wide the table's own space is, and not how wide the screen is. So it makes cards in a narrow sidebar too. Each cell carries its heading in `data-heading`, and the CSS writes it in front.

There's a catch: when CSS changes how a table is drawn, some browsers stop telling screen readers that it's a table. That's why every part says what it is, such as `role="row"`.

In older browsers without `@container`, it stays a table, and scrolls sideways.

## Drawing Your Own Cells

`cell` draws every cell, so you can put a button, a link or a badge in one:

```svelte
<DataGridBasic {data} {columns}>
  {#snippet cell(row, column, words)}
    {#if column.id === 'email'}
      <a href="mailto:{row.email}">{words}</a>
    {:else}
      {words}
    {/if}
  {/snippet}
</DataGridBasic>
```

It's ordinary Svelte, so nobody can sneak HTML onto your page through your data. Searching can't see what you draw. If you show "Out sick" for `sick`, use a `formatter` for the words, and both will agree.

## State Flow Diagram

```
┌─────────────┐  type in the box   ┌─────────────┐
│ all rows,   │ ─────────────────► │ found rows, │
│ page 1      │ ◄───────────────── │ page 1      │
└──┬───────▲──┘   empty the box    └─────────────┘
   │ Next  │ Previous, or press a heading
   ▼       │
┌──────────┴──┐
│ page 2, 3…  │
└─────────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `data` | `T[]` | required | The rows. Give each one an `id` if you can. |
| `columns` | `DataGridColumn[]` | required | The columns, from left to right. |
| `label` | `string` | `'Table'` | What the table is about. Screen readers say it. |
| `searchable` | `boolean` | `true` | Whether there's a search box. |
| `pageSize` | `number` | `10` | How many rows to show at once. `0` shows them all. |
| `cell` | `Snippet<[row, column, words]>` | none | Draws each cell your own way. |

**Each column has:**

| Part | Type | Description |
|------|------|-------------|
| `id` | `string` | Which part of each row to show. `'name'` shows `row.name`. |
| `header` | `string` | The heading. |
| `type` | `'text' \| 'number' \| 'date'` | Numbers get commas, and line up on the right. Days are written "31 Oct 1742". |
| `formatter` | `(value, row) => string` | Turns a value into the words people see. |
| `sortable` | `boolean` | `false` leaves out the sort button. |

To change the colour, set `--grid-color` on whatever the table is inside.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `cellRenderer: (value) => '<b>…</b>'` | `{#snippet cell(row, column, words)}`, with ordinary Svelte inside. |
| `cellStyle`, `cellClass` | The `cell` snippet, with your own `class` or `style`. |
| `filterable` | `searchable`, the same as DataGridAdvanced. |
| `sortable={false}` on the table | `sortable: false` on each column. |
| `width` on a column | Gone. The browser gives each column the room it needs. |
| `striped`, `hoverable`, `compact` | Gone. It always has stripes, and lights up the row under the mouse. |
| `--dgb-accent` and the other colours | `--grid-color` |
| `sanitise.ts`, `htmlUtils.ts`, `sanitize-html` | Delete them, if nothing else uses them. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Your page takes rows away while someone is on the last page | They see the new last page. |
| Someone presses Next on the last page | Nothing, but the button keeps the keyboard's place. |
| Two rows have the same `id` | Svelte stops with an error, so make each one different. |
| A day can't be read, such as `'soon'` | It shows the words as they are. |
| `pageSize` is `0` and there are hundreds of rows | It works, but sorting takes longer, as every row is on the page. |
| There are many columns, and room for a table but not all of them | The table scrolls sideways. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/DataGridBasic.svelte    the component
src/lib/components/DataGridBasic.md        this guide
src/lib/components/DataGridBasic.test.ts   unit tests
src/routes/datagrid/+page.svelte           the demo, with all three DataGrid components
tests/datagridbasic.spec.ts                browser tests
```
