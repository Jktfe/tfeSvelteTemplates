# StatCard

## What Does It Do? (Plain English)

It shows one number: what it is, how big it is, how it has changed, and whether that is good news.

```svelte
<StatCard title="Revenue" value="£12,450" delta="8.2%" deltaLabel="vs last week" />
<StatCard title="Errors" value={47} delta="-23%" good="down" />
```

## How It Works (Pseudo-Code)

```
show the title, then the value (with commas, if it is a number)
does delta start with a number? (a sign and a currency mark may come first)
  no             -> show delta as it is
  all noughts    -> "No change"
  a minus sign   -> down, otherwise up
  down/up equals `good`?  -> green and a tick, otherwise red and a cross
```

## Writing the Change

`delta` is text, so write it as you'd say it: `8.2%`, `-3`, `+£40`, `-2 days`. **Put a minus sign in front if it went down:** `-5%`, not `5% down`. Any kind of minus or dash works. A plain number works too, and `null` shows nothing. To add a unit to one from a database, write ``delta={`${change}%`}``.

The text after the sign is shown just as you wrote it, so add your own commas there. Anything that doesn't start with a number, such as `new` or `new in 2024`, is shown as words, with no arrow and no judgement.

## Good News

Up is good unless you say `good="down"`. The arrow says which way it went, and the ✓ or ✕ says whether that's welcome, so nothing rests on colour. Screen readers hear the change once: "Up 8.2% vs last week (good)".

## Counting Up and Changing Size

Put anything in place of the number. With CountUp beside it:

```svelte
<StatCard title="Cups of tea" delta="+340">
  <CountUp value={2480} />
</StatCard>
```

Size follows `font-size`, so set that on anything around the card.

## State Flow Diagram

```
delta ── not a number first ──> shown as it is
      ── zero ───────> "No change"
      ── up or down ─> same way as good? ── yes ─> ✓ green
                                         ── no ──> ✕ red
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `string` | required | What the number is. |
| `value` | `string \| number` | `''` | A number gets commas; text is shown as written. |
| `delta` | `string \| number \| null` | none | The change. A minus sign means down. |
| `deltaLabel` | `string` | `''` | Words after the change. |
| `good` | `'up' \| 'down'` | `'up'` | Which way is good news. |
| `locale` | `string` | `'en-GB'` | Whose commas and full stops to use for `value`. |
| `children` | `Snippet` | none | Shown in place of `value`. |

## Edge Cases

- A year as a number would get a comma. Pass it as text: `value="2026"`.
- The title is a paragraph, not a heading, so a row of cards adds nothing to the page outline. Put your own heading above them.
- A card doesn't light up when pointed at, as there is nothing to press. To make one a link, wrap it in one.

## Coming From the Old Version

- `delta={8.2} deltaSuffix="%"` is now `delta="8.2%"`.
- `positiveDirection` is now `good`.
- `size` has gone: set `font-size` around the card.
- `icon` has gone: put it in the title. `class` has gone: wrap the card instead.

## Dependencies

Svelte 5. Nothing else.

## File Structure

```
src/lib/components/StatCard.svelte   # the component
src/lib/components/StatCard.md       # this guide
src/lib/components/StatCard.test.ts  # tests
src/routes/statcard/+page.svelte     # demo
```
