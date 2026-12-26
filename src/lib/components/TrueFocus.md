# TrueFocus — Technical Logic Explainer

## What Does It Do? (Plain English)

TrueFocus plays with a phrase the way a camera plays with a scene. A frame moves from word to word. The word inside it is sharp, and the others are blurred. At the end, the frame opens around the whole phrase and everything is sharp.

It suits one short phrase, such as a heading. Pointing at a word focuses on that one.

## How It Works (Pseudo-Code)

```
split the phrase into words

when the phrase scrolls into view:
  give each word a turn
  then give the whole phrase a turn, and stop

whichever has its turn is sharp, and the frame goes to it
if someone points at a word, that word has its turn instead
```

## The Core Concept: A Frame That Follows a Name

The script never measures a word. It only says whose turn it is. CSS anchor positioning does the rest:

```css
.focused {
	anchor-name: --in-focus; /* "the frame belongs on me" */
}

.frame {
	position: absolute;
	position-anchor: --in-focus;
	top: anchor(top);
	left: anchor(left);
	width: anchor-size(width);
	height: anchor-size(height);
	transition: 0.35s;
}
```

When the next word gets the name, the frame slides over and changes size to fit. If the words wrap onto a new line, the frame follows them there too.

## Only the Corners

The frame has an ordinary border. A mask hides all of it except four small squares, one at each corner. That gives the look of a camera's viewfinder without four extra elements.

## State Flow Diagram

```
 scrolls into view
        │
        ▼
 word 1 ──► word 2 ──► … ──► last word ──► whole phrase (stops)
   ▲                             │
   └────────── if loop ──────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `text` | `string` | — | The phrase. |
| `cycleDuration` | `number` | `700` | How long each word stays in focus, in milliseconds. |
| `color` | `string` | `'currentColor'` | Colour of the frame. Any CSS colour. |
| `blur` | `string` | `'0.12em'` | How blurred the other words are, as a CSS length. Use `0` to leave them sharp. |
| `loop` | `boolean` | `false` | Keep going round, instead of stopping after one pass. |

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| The browser doesn't support anchor positioning | The words still come into focus in turn, without the frame. |
| Someone prefers less motion | The whole phrase is sharp from the start. |
| JavaScript hasn't loaded | The whole phrase is sharp, so it can always be read. |
| Someone uses a screen reader | They hear an ordinary phrase. |
| The phrase leaves the screen | It stops, and plays again when it comes back. |
| A word is too long for the space | It breaks onto another line, and the frame goes round all of it. |
| There's only one word | It stays sharp, with the frame around it. |
| The phrase is long, or `loop` is on | It may move for more than five seconds. Accessibility rules ask for a way to pause that, so keep phrases short, or add a pause button that turns `loop` off. |

## Dependencies

None beyond Svelte 5. The component works with or without Tailwind.

## File Structure

```
src/lib/components/TrueFocus.svelte     # the component
src/lib/components/TrueFocus.md         # this guide
src/lib/components/TrueFocus.test.ts    # tests for the words themselves
tests/true-focus.spec.ts                # tests in real browsers
src/routes/truefocus/+page.svelte       # the demo page
```
