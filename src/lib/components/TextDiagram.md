# TextDiagram

## What Does It Do? (Plain English)

You write a few short lines, and TextDiagram draws the flow chart. Change a word, and the drawing changes with it. There's nothing to drag into place.

## How It Works (Pseudo-Code)

```text
read the words
if they make sense  → draw boxes and arrows as an SVG, and remember it
if they don't (yet) → keep the last drawing, and say which line to look at
if the space is too narrow for a wide chart → draw it running downwards
```

## Writing a Flow Chart

```text
flowchart TD
  A[Boil the kettle] --> B{Milk?}
  B -- yes --> C[Add milk]
  B -- no --> D([Drink it black])
```

- **The first line** says which way it runs: `TD` is top down, and `LR` is left to right.
- **`A` and `B` are nicknames,** so you can mention a box again without writing it out.
- **Brackets choose the shape:** `[a step]`, `{a question}`, `([an end])` or `((a circle))`.
- **`-->` is an arrow.** To put words on it, write `-- yes -->`.

This way of writing is called Mermaid. GitHub, Notion and Obsidian read it too, so you can paste a chart from one to another. [Mermaid's guide](https://mermaid.js.org/syntax/flowchart.html) lists everything it can do.

## Why Use a Package?

Deciding where every box goes, without arrows crossing, is hard: it takes thousands of lines. [Pele](https://pele.run) does that part, and it needs nothing else installed. We ask it for flow charts only, which adds about 58 kB to a page that uses one.

Want another kind of diagram? Import it and register it as well:

```ts
import sequence from 'pele/diagrams/sequence';
register(flowchart, sequence);
```

## Is It Safe to Show Other People's Diagrams?

Pele treats everything as plain text, and refuses links that would run code. We also turn off pictures, because loading one tells its owner that somebody looked. Ordinary web links still work, so a stranger's diagram could link anywhere.

Our tests try nine ways to get code through, and none works. That isn't proof that no way exists. If strangers can save diagrams that other people will open, add a second lock: a [Content Security Policy](https://svelte.dev/docs/kit/configuration#csp), which tells the browser to run only your own code.

## State Flow Diagram

```text
drawn ── words change, and make sense ──▶ drawn again
drawn ── words don't make sense ──▶ last drawing, with a message
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` | — | The flow chart, in Mermaid's words. |
| `label` | `string` | `'Flow chart'` | What it shows, for screen readers. |
| `class` | `string` | `''` | A class for the outer element. |

To change the colours, give your own class the [names Pele uses](https://pele.run/theming), such as `--pele-surface` for the boxes.

## Edge Cases

- **On a phone,** a wide chart turns to run downwards. If it still doesn't fit, it shrinks a little, then scrolls sideways.
- **Screen readers** can read the words in the chart, but not how it's joined up. If that matters, say it in a sentence nearby too.
- **Without JavaScript,** the chart is still there, drawn by the server.
- **Want people to drag boxes about?** That's a different job. This one places them for you.

## Dependencies

- `svelte`
- `pele` — draws the chart. MIT licence.

## File Structure

- `TextDiagram.svelte` — copy this file.
- `TextDiagram.test.ts` and `tests/text-diagram.spec.ts` — tests.
- `src/routes/textdiagram/+page.svelte` — try it live.
