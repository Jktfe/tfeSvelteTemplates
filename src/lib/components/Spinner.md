# Spinner

## What Does It Do? (Plain English)

It juggles three balls while somebody waits. Its size follows `font-size` and its colour follows `color`, so it looks right wherever you put it.

**If the words are already on the page, use `label=""`.** "Submitting…" beside it says everything.

## How It Works (Pseudo-Code)

```
keep the space, but stay invisible for 300ms
then juggle
if there is a label:
  start an empty status
  after 300ms, put the words in it
```

## In a Button

Mark a busy button with `aria-disabled`, and ignore presses while it is busy. A `disabled` button drops the keyboard back to the top of the page.

```svelte
<button aria-disabled={saving} onclick={() => saving || save()}>
  {#if saving}<Spinner label="" /> Saving…{:else}Save{/if}
</button>
```

## Two Movements for Each Ball

One animation carries a ball across and back at a steady speed. A second throws it high on the way over and dips it on the way back. Both run for the same time, and each ball starts a third of a turn after the one before. That pattern is called a shower, and it keeps the balls apart even at the size of a letter.

## The Wait Before It Shows

A spinner that appears for a tenth of a second makes a page feel slower. The balls are hidden by CSS for the first 300ms, so this works without JavaScript. Their space is there from the start, so nothing jumps when they appear.

## Telling a Screen Reader

A status that is added to the page with its words already inside is often not announced. So it starts empty, and the words arrive 300ms later. If it has gone by then, nothing is said.

That is still not certain, as the status itself is new. The surest way is to keep a status of your own on the page, and change what it says:

```svelte
<p role="status">{loading ? 'Fetching your socks' : ''}</p>
{#if loading}<Spinner label="" />{/if}
```

## State Flow Diagram

```
 [ invisible, silent ] ── 300ms ──▶ [ juggling, words announced ]
          └──────── removed first ──▶ [ nothing seen or heard ]
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `'Loading'` | What a screen reader hears. `''` if the words are already on the page. |

## Edge Cases

| Situation | What happens |
| --- | --- |
| Less motion | The balls sit in a row and take turns to brighten. |
| JavaScript is off | It juggles. The words for screen readers are missing. |
| High contrast or dark | The balls follow the text colour. They are drawn with borders, as high contrast wipes backgrounds. |

## Coming From the Old Version

| Before | Now |
| --- | --- |
| `variant` | Gone. It juggles. |
| `size` | Set `font-size` around it. |
| `color` | Set `color` around it. |
| `ariaLabel` | `label` |
| `label`, shown beside it | Write the words beside it, and use `label=""`. |
| `class` | Gone. Wrap it in an element of your own. |

## Dependencies

None.

## File Structure

```
src/lib/components/Spinner.svelte         # the spinner
src/lib/components/Spinner.md             # this guide
src/lib/components/Spinner.test.ts        # what screen readers are told
tests/spinner.spec.ts                     # checks it in real browsers
src/routes/spinner/+page.svelte           # demo page
```
