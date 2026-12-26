# TerminalWindow

## What Does It Do? (Plain English)

**A little show: somebody types, and something answers.**

It looks like a terminal, but it never runs anything. You give it the lines, and it types them out when people scroll to it. They can skip to the end, play it again, or copy the commands.

For code to read and take away, use CodeBlock.

## How It Works (Pseudo-Code)

```
put every line on the page, as ordinary words
work out when each one should start

when some of it can be seen:
  uncover each line when its turn comes, and commands a letter at a time

when the last one has appeared, or somebody presses Skip:
  stop hiding things
```

## Why the Words Are There From the Start

The words aren't added one by one. They're all there, and CSS uncovers them. So the window is its full height from the beginning, and nothing underneath it gets pushed down. A screen reader hears whole lines, and never single letters.

It's best further down the page, where nobody sees it get ready. At the very top, somebody on a slow connection could read the words for a moment, and then see them vanish and be typed out again.

If the show can't happen, nothing is hidden. That's how it looks without JavaScript, with less motion, in high contrast and on paper.

## How the Typing Works

A command's letters are see-through, and a background shows through them, as if they were cut out of card. The background starts with no width and grows by one letter at a time:

```css
.typing {
  color: transparent;
  background: linear-gradient(white, white) no-repeat;
  background-clip: text;
  animation: type 2s steps(20) both; /* 20 letters */
}

@keyframes type {
  from { background-size: 0% 100%; }
  to { background-size: 100% 100%; }
}
```

When a long command goes on to a second line, the background follows it. A second background, one letter wide, is the cursor.

## What Copy Takes

Only the commands, one to a line. The answers would do nothing useful in a real terminal, and "The cat denies it" might do something surprising. Selecting the words by hand leaves out the `$` too.

Browsers only let a page copy on `https` or on your own computer. Anywhere else, it says "Couldn't copy".

## Coming From the Old Version

| Before | Now |
|---|---|
| `type: 'llm'` | `type: 'output'` |
| `typingSpeed`, `delayBetweenLines` | Gone. There's one speed |
| `\b` to rub out a letter | Gone. Type it the way it should end up |
| A `{#key}` block to play it again | Gone. There's a button |
| 600px at the widest, and centred | It fills the space it's in. Put `max-width` on something around it |

## State Flow Diagram

```
 still ──► waiting ── it's seen ──► playing ── the end, or Skip ──► done
 (no JavaScript, or                    ▲                              │
  less motion: stays here)             └───────── Play again ─────────┘
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `lines` | `{ type, text }[]` | needed | What's typed, and what answers. `type` is `'command'`, `'output'` or `'error'`. |
| `title` | `string` | `'Terminal'` | The words at the top of the window. |

## Edge Cases

| What happens | What it does |
|---|---|
| A command is too long for one line | It goes on to the next, and so does the typing. |
| Somebody presses Skip twice | The second press is ignored for half a second, so it doesn't start again. |
| There are no commands | There's no Copy button. |
| Two or more spaces in a line | They're kept, so columns line up. |
| Emoji or wide letters in a command | They're uncovered in the right order, but the cursor may be a little out. |
| The page reads right to left | The terminal still reads left to right, as commands do. |
| Part of the text looks like HTML | It's shown as it is, and never run. |

## Dependencies

None, beyond Svelte 5.

## File Structure

```
src/lib/components/TerminalWindow.svelte      the component
src/lib/components/TerminalWindow.md          this guide
src/lib/components/TerminalWindow.test.ts     quick tests
tests/terminalwindow.spec.ts                  tests in a real browser
src/routes/terminalwindow/+page.svelte        the demo
```
