# FilterChips

## What Does It Do? (Plain English)

It's a row of chips above a list. People press the ones they want, as many as they like, and the list gets shorter. **Clear** lets them start again.

**Think of it like:** describing something you've lost. "It's alive" narrows it down. "It's alive, and it's musical" narrows it down a lot.

It only tells you what's chosen. Your page does the narrowing, in one line.

## How It Works (Pseudo-Code)

```
draw a row of real check boxes, with their squares hidden and their words in chips

when one is pressed:
  add it to the chosen ones, or take it away
  swap its plus for a tick

when Clear is pressed:
  choose nothing
  move the keyboard to the first chip, as Clear is about to hide
```

## Which One Do I Want?

- **Several at once, above a list that changes:** FilterChips.
- **A question in a form, with help and errors:** CheckboxGroup.
- **Only one:** SegmentedControl.
- **More than about a dozen:** Combobox with `multiple`. Forty chips would fill a phone's screen, and people can type to find one there.
- **The cards as well as the buttons:** ShuffleGrid.

## Every One, or Any of Them?

This is the one word to think about.

```js
// Must match every chip. Each press makes the list shorter.
things.filter((thing) => chosen.every((word) => thing.is.includes(word)));

// Can match any chip. Each press makes the list longer, after the first.
things.filter((thing) => !chosen.length || chosen.some((word) => thing.is.includes(word)));
```

Use `some` when a thing can only be one of the choices, such as its colour. Nothing is both red and blue, so `every` would leave you with an empty list. `some` also needs `!chosen.length`, or the list would be empty before anybody pressed anything.

## Saying How Many Are Left

Put the number in a `role="status"` line, and a screen reader says it when it changes. Keep that line on the page all the time, and only change its words.

If people press several chips quickly, it can be kinder to wait until they stop:

```svelte
<script lang="ts">
  let { howMany }: { howMany: string } = $props();
  let said = $state('');

  $effect(() => {
    const words = howMany;
    const timer = setTimeout(() => (said = words), 500);
    return () => clearTimeout(timer);
  });
</script>

<p role="status">{said}</p>
```

## In a Form

Give it a `name`, and each chosen chip is sent under it. On the server, `data.getAll('umbrella')` gives you the list. A reset button goes back to the ones it started with.

## Colours and Size

It follows the page's light or dark theme, and its words follow `font-size`. Set `--filter-chips-colour` for a chosen chip and `--filter-chips-ink` for the words on it, on anything around the chips. Set both together, so that the words are easy to read.

## Coming From the Old Version

| Before | Now |
|---|---|
| `ariaLabel` | `label`, which everybody can see |
| `onChange` | Use `bind:selected`, and `$derived` or `$effect` if something should follow it |
| `showAll`, `allLabel` | Gone. Clear does it |
| `removable`, `onRemove` | Gone. Press the chip again |
| `mode="single"` | SegmentedControl |
| `activeBg`, `activeText` | `--filter-chips-colour`, `--filter-chips-ink` |
| `size` | `font-size` on something around it |
| `class` | Style something around it instead |

## State Flow Diagram

```
 nothing chosen ── press a chip ──► some chosen ── press more, or fewer ──┐
   Clear hidden                      Clear showing ◄──────────────────────┘
        ▲                                 │
        └── Clear, or let go of the last ─┘
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` | needed | The words above the chips. |
| `options` | `(string \| { value, label, count? })[]` | needed | Plain words, or a value and a label for each. A count goes after the words. Each value should be different. |
| `selected` | `string[]` | `[]` | The ones that are chosen. Use `bind:selected`. |
| `name` | `string` | none | The name to send them under, if they're in a form. |

## Edge Cases

| What happens | What it does |
|---|---|
| Lots of chips | They go on to the next line. Nothing scrolls sideways. |
| A very long word | It breaks inside its chip. |
| A chosen value isn't in `options` | It stays chosen, with no chip to show for it, until somebody presses Clear. |
| Nothing is chosen | Clear is hidden, from the keyboard too, but keeps its space so nothing moves. |
| Somebody holds Enter on Clear | The first chip ignores it until they let go, or it would send the form. |
| High contrast | A chosen chip has a tick and the others have a plus, so it never depends on colour. |
| Less motion | The colours change at once. |

## Dependencies

None, beyond Svelte 5.

## File Structure

```
src/lib/components/FilterChips.svelte       the component
src/lib/components/FilterChips.md           this guide
src/lib/components/FilterChips.test.ts      quick tests
tests/filterchips.spec.ts                   tests in a real browser
src/routes/filterchips/+page.svelte         the demo
```
