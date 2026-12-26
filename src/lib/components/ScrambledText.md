# ScrambledText

## What Does It Do? (Plain English)

ScrambledText shows a message with its letters mixed up. When someone scrolls to it, it works itself out from left to right, like a code being cracked. Press it to scramble it again.

## How It Works (Pseudo-Code)

```
mix up the letters in every word
wait until someone can see it

many times a second:
    solved = how many letters should be right by now
    show those letters
    mix up the rest again
```

## The Core Concept: Words Use Their Own Letters

Most effects like this swap in random letters. An "i" becomes a "W", the word gets wider, and everything after it jumps about.

Here, each word is only ever mixed up with its own letters. "Biscuits" might be "stubisci", but it's still the same width, so the page around it stays still. It also works in any alphabet, with no list of letters to choose from.

## Accessibility: Always the Real Words

The button has an `aria-label` with the real message, so screen readers never hear the jumble. If someone prefers less motion, nothing is ever scrambled.

## State Flow Diagram

```
 mixed up ──► working it out ──► solved
   someone          ▲               │
   sees it          └───────────────┘
                        press
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `text` | `string` | — | The secret message. |
| `seconds` | `number` | `3` | How long it takes to work out the whole message. |

To change the colour of letters that aren't right yet, set `--scrambled` on whatever the words are inside. It's normally `#0d9488`.

To play it when something else happens, such as another button being pressed, put it in a key block:

```svelte
{#key presses}<ScrambledText text="Toast, but fancy" />{/key}
```

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `duration` in milliseconds | `seconds` |
| `pool` | Gone. Words use their own letters. |
| `order` | Gone. It always goes from left to right. |
| `replayOnHover` | Gone. Press it to play it again. |
| `autoStart`, `delay` | Gone. It starts when someone scrolls to it. |
| `class` | Gone. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Someone prefers less motion | The real words are there from the start. |
| JavaScript is turned off | The same: just the words. |
| It's at the top of the page | The real words may show for a moment before the page's script starts. |
| Someone presses it halfway through | It starts again. |
| A word has one letter | There's nothing to mix up, so it's always right. |
| The words don't fit on one line | They wrap in the same places, scrambled or not. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/ScrambledText.svelte    the component
src/lib/components/ScrambledText.md        this guide
src/lib/components/ScrambledText.test.ts   unit tests
src/routes/scrambledtext/+page.svelte      the demo
tests/scrambledtext.spec.ts                browser tests
```
