# ClickSpark

## What Does It Do? (Plain English)

ClickSpark makes sparks fly from wherever you click. Wrap it round a button, a link or a picture, and it feels as if you've really hit something.

## How It Works (Pseudo-Code)

```
when someone clicks what's inside:
  find out where the pointer was
  (or the middle of the button, if they pressed Enter)
  draw a ring of sparks there, each facing its own way
  CSS flies them outwards
  0.6 seconds later, take them away
```

## The Core Concept: Turn, Then Go Straight

There are no sums to work out where each spark lands. Each one turns to face its own way, and then moves forwards.

```css
transform: rotate(var(--angle)) translateX(var(--distance));
```

The order matters. After the turn, "forwards" points somewhere different for every spark, so ten of them make a ring.

## Staying Out of the Way

- The wrapper uses `display: contents`, so the page is laid out as if it weren't there.
- The sparks are in a `popover`. The browser draws those above everything else, so nothing cuts them off and they never add a scrollbar.
- Clicks go straight through the sparks.

## State Flow Diagram

```
          click                      0.6 seconds later
nothing ────────► sparks are flying ──────────────────► nothing
                    │        ▲
                    └────────┘
              another click adds more
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `Snippet` | — | What people click. |
| `color` | `string` | `'#f59e0b'` | Any CSS colour. |
| `shape` | `'line' \| 'dot' \| 'plus' \| 'star'` | `'line'` | What each spark looks like. |
| `count` | `number` | `10` | How many sparks fly each time. |
| `distance` | `number` | `80` | How far they fly, in pixels. |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `sparkColor`, white unless you changed it | `color`, amber unless you change it. White couldn't be seen on a white page. |
| `sparkCount` | `count` |
| `spreadRadius` | `distance` |
| `sparkSize`, `duration`, `easing` | Gone. |
| `class` | Gone. The wrapper has no box of its own now, so put your class on what's inside. |
| `getSparkAngles` | Gone. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Someone prefers less motion | No sparks. The click works as usual. |
| They press Enter or Space | The sparks fly from the middle of the button. |
| They click very quickly | Every click gets its own sparks. |
| It's round a label with a checkbox in it | A click on the words makes two bursts, because the browser clicks the checkbox as well. Put it round the checkbox alone to get one. |
| The button is disabled | No click, so no sparks. |
| Something inside stops the click with `stopPropagation()` | ClickSpark never hears about it, so there are no sparks. |
| The browser is too old for popovers | It still works, but an open dialog may cover the sparks. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/ClickSpark.svelte   # the component
src/lib/components/ClickSpark.md       # this guide
src/lib/components/ClickSpark.test.ts  # unit tests
tests/bursts.spec.ts                   # tests in real browsers
src/routes/clickspark/+page.svelte     # the demo page
```
