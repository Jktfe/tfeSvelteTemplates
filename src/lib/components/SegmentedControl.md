# SegmentedControl

## What Does It Do? (Plain English)

**SegmentedControl is for giving an answer. Tabs are for choosing what to read.**

It shows a few choices in a row, and people pick one. A highlight slides across to it.

**Think of it like:** the buttons on an old car radio. Press one, and the last one pops out.

## How It Works (Pseudo-Code)

```
draw a row of real radio buttons, with their circles hidden and their words showing

the picked one gets a name: "picked"
the highlight sits wherever "picked" is

when they pick another:
  the name moves, so the highlight slides after it
```

## Why They're Real Radio Buttons

The browser already knows how to do "pick one of these". The arrow keys move the pick and skip any that are switched off. Tab goes to the picked one and then straight past the rest. Screen readers say how many there are, and it all works before any JavaScript arrives.

## How the Highlight Slides

There's only one highlight, and nothing measures where it should go. The picked choice has `anchor-name: --picked`, and the highlight's edges are set to that anchor's edges. When the name moves to another choice, the edges change, and an ordinary CSS transition does the rest. It follows a longer word, a second row or a right-to-left page without being told.

`anchor-scope` keeps the name inside its own control, so two on a page never share a highlight.

Browsers from before 2026 may not know about anchors. They colour in the picked one, and it doesn't slide.

## In a Form

Give it a `name`, and it's sent like any other answer. A reset button goes back to the one it started with, even if that was none.

Give each one on the page its own `name`. Two with the same name in the same form, or outside any form, are one set of radio buttons to the browser, so picking in one clears the other.

To switch the whole thing off, put it in a `<fieldset disabled>`.

## Pictures Instead of Words

Draw each choice yourself with the `choice` snippet. Screen readers still say its `label`.

```svelte
<script lang="ts">
  import SegmentedControl from '#lib/components/SegmentedControl.svelte';

  let side = $state('start');
  const options = [
    { value: 'start', label: 'Start' },
    { value: 'end', label: 'End' }
  ];
  const lines: Record<string, string> = { start: 'M3 6h18M3 12h10M3 18h14', end: 'M3 6h18M11 12h10M7 18h14' };
</script>

<SegmentedControl label="Where the words go" {options} bind:value={side}>
  {#snippet choice(option)}
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d={lines[option.value]} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
    </svg>
  {/snippet}
</SegmentedControl>
```

## Colours and Size

It follows the page's light or dark theme, and its size follows `font-size`. Set `--segmented-colour` for the highlight and `--segmented-ink` for the words on it. Set both together, so that the words are easy to read.

## Coming From the Old Version

| Before | Now |
|---|---|
| `ariaLabel` | `label` |
| `onChange` | Use `bind:value`, and `$derived` or `$effect` if something should follow it |
| `icon` | Put it in the `choice` snippet, or in the label |
| `activeBg`, `activeText` | `--segmented-colour`, `--segmented-ink` |
| `size` | `font-size` on something around it |
| `equalWidth` | Gone. Each choice is as wide as its words |
| `class` | Style something around it instead |

## State Flow Diagram

```
 none picked ── press one ──► picked ── press another ──► that one's picked
      ▲                          │
      └──── a reset button ──────┘   (or back to the one it started with)
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` | — | What they're choosing. Screen readers say this. |
| `options` | `SegmentedOption[]` | — | Each has a `value` and a `label`. Add `disabled` to one that can't be picked. |
| `value` | `string` | `''` | The one that's picked. Use `bind:value`. |
| `name` | `string` | — | What to call the answer in a form. |
| `choice` | `Snippet<[SegmentedOption]>` | its label | Draws each choice your own way. |

## Edge Cases

| Situation | What happens |
|---|---|
| There isn't room for them all | They go on to the next line, and the highlight slides between the lines. |
| `value` isn't one of the options | Nothing is picked, and there's no highlight. |
| One of them is sold out | It's crossed out, and the arrow keys skip it. |
| The page reads right to left | The first choice is on the right. |
| Somebody presses an arrow key at the end | The browser decides. Chrome goes round to the other end, and Safari's engine stays put. |
| High-contrast mode | The picked one uses the computer's own highlight colour. |
| Less motion | The highlight jumps instead of sliding. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/SegmentedControl.svelte    the component
src/lib/components/SegmentedControl.md        this guide
src/lib/components/SegmentedControl.test.ts   quick tests
src/routes/segmentedcontrol/+page.svelte      the demo
tests/segmented-control.spec.ts               tests in real browsers
```
