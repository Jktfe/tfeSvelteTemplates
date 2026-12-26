# ShinyText

## What Does It Do? (Plain English)

ShinyText slides a streak of colour across your words, as if they'd just been polished. When the streak leaves, a small star twinkles in the corner.

## How It Works (Pseudo-Code)

```
write the words
write them again on top, see-through except for one streak
slide the streak from left to right
make the star twinkle
wait, and start again
```

## The Core Concept: A Second Copy on Top

The words are ordinary text, in whatever colour they already had. A second copy sits on top, made by `::after`. It's filled with a gradient that's see-through except for the streak, and `background-clip: text` cuts that gradient to the shape of the letters.

The words underneath never change, so they can still be read, copied and translated.

## CSS Animation Strategy

The gradient is three times as wide as the words, with the streak in the middle. Moving it from one end to the other takes the streak right across. That takes the first half of the time, and the star twinkles in the second half.

## State Flow Diagram

```
 streak slides across ──► star twinkles ──► short rest
          ▲                                      │
          └──────────────────────────────────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `text` | `string` | — | The words. |
| `seconds` | `number` | `3` | How long it is from one streak to the next. |
| `paused` | `boolean` | `false` | Holds the streak where it is. |

Two CSS variables change the colours. Set them on whatever the words are inside:

| Variable | Default | Description |
|----------|---------|-------------|
| `--shine` | orange, pink, blue | The streak's colours, with commas between them, such as `gold, white, gold`. Use at least one. |
| `--star` | `#f59e0b` | The star's colour. |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `baseColor` | Gone. The words keep the colour they had. |
| `shineColor` | `--shine` in your CSS. |
| `duration` | `seconds` |
| `direction`, `loop`, `delay`, `class` | Gone. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Someone prefers less motion | The star stays still, and there's no streak. |
| Someone uses a screen reader | It reads the words once. |
| JavaScript is turned off | It works the same. |
| The words don't fit on one line | They wrap, and the streak crosses every line at once. The star stays with the last letter. |
| Someone uses high contrast colours | The streak is switched off, so the words stay clear. |
| The words end at the very edge of the page | The star sits on the corner of the last letter, so its tip may be cut off. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/ShinyText.svelte    the component
src/lib/components/ShinyText.md        this guide
src/lib/components/ShinyText.test.ts   unit tests
src/routes/shinytext/+page.svelte      the demo
tests/shinytext.spec.ts                browser tests
```
