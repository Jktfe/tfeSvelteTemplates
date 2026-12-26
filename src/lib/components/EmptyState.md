# EmptyState

## What Does It Do? (Plain English)

It's what you show when there's nothing to show: an empty list, a search that found nothing, or a page somebody hasn't filled in yet.

A blank space looks broken. An EmptyState says what's missing, says why, and can offer a button that helps.

## How It Works (Pseudo-Code)

```
your page:  is there anything to show?
              yes → show it
              no  → show an EmptyState

EmptyState: a column, in the middle
              the icon, if there is one
              the title
              your words, if there are any
              your button, if there is one
```

It doesn't decide anything itself. Your page does that, with an `{#if}`:

```svelte
{#if letters.length}
  <ul>…</ul>
{:else}
  <EmptyState title="No letters">No bills either, so it isn't all bad.</EmptyState>
{/if}
```

## Its Colours and Size Come From You

It has no colours of its own. The words, the dashed line and the background all come from whatever it's in, so it fits in a light page, a dark one, or a blue one.

Its size comes from the words around it too. Put it in something with a bigger `font-size`, and the title, the words and the spaces all grow:

```svelte
<div style="font-size: 1.5rem">
  <EmptyState title="The gallery is empty" />
</div>
```

If it's going inside a card or a box you already have, add `plain` to take the dashed line away.

## What to Write

- **Say what's missing.** "No letters" is better than "No data".
- **Say what to do next,** if there's something to do. One button is plenty.
- **Don't blame anybody.** "We couldn't find any" is kinder than "Invalid search".

If the list is still loading, use SkeletonLoader. Only say it's empty once you know.

## State Flow Diagram

```
nothing to show → EmptyState appears
                      │ somebody presses the button, or something arrives
                      ▼
your page has something to show → EmptyState goes
```

## Props Reference

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` | `string` | needed | What's missing, in a few words. |
| `children` | `Snippet` | none | A sentence or two. Write it between the tags. |
| `icon` | `Snippet` | none | A small drawing or picture. Screen readers skip it. |
| `action` | `Snippet` | none | A button or a link that helps. |
| `plain` | `boolean` | `false` | Takes the dashed line away. |

**If you had an older copy:** `description` is now whatever you write between the tags. `variant="minimal"` is now `plain`. Instead of `variant="card"`, put a plain one in a card of your own. Instead of `size` and `class`, style whatever it's in.

## Edge Cases

- **The button makes the EmptyState go away:** the keyboard was on that button, so it loses its place. After the change, move the focus to whatever comes next. The demo does this when you hang a picture.
- **Screen readers:** it has `role="status"`, which asks them to read it out when it appears. Some only notice a change in something that was already on the page. If it matters, keep a `role="status"` of your own on the page, and put the number of results in it.
- **The title isn't a heading,** so it can't upset the order of the ones on your page.
- **Long words** wrap, and don't stick out.
- **Older browsers:** if they don't know `color-mix()`, the dashed line is stronger. That's all.

## Dependencies

None, beyond Svelte 5.

## File Structure

```
src/lib/components/EmptyState.svelte     the component
src/lib/components/EmptyState.md         this guide
src/lib/components/EmptyState.test.ts    unit tests
src/routes/emptystate/+page.svelte       the demo
tests/emptystate.spec.ts                 browser tests
```
