# GestureGate — Technical Logic Explainer

## What Does It Do? (Plain English)

GestureGate puts frosted glass over something. Draw a circle on it, and the frost melts away from where you drew. You can ask for a tick instead.

It suits a surprise, a spoiler, or a small celebration at the end of a list.

**This isn't security.** The frost only covers things on the screen. What's behind it is already in the page, and anyone can find it. To keep something private, check who's asking on your server before you send it.

## How It Works (Pseudo-Code)

```
when a finger or mouse goes down on the pad:
  start a new line

as it moves:
  add each place to the line

when it's let go:
  if the line looks like the shape: melt the frost
  if it was a real try: say "Not quite"
  if it was only a tap: do nothing

if anything unexpected happens on the way:
  throw the line away
```

## The Core Concept: Is That a Circle?

People draw wobbly circles, so the test has to be kind. It draws the smallest box that fits round the line, takes the middle of that box, and asks three questions:

1. **Is it big enough?** At least a third of the pad, so a twitch doesn't count.
2. **Did it go most of the way round?** Seen from the middle, the line has to turn through 300 of the 360 degrees. Going back the other way takes away again, so a scribble adds up to almost nothing.
3. **Is it roundish?** The nearest part has to be at least 40% as far from the middle as the farthest part.

A tick has to go down to the right, then back up to the right, without wandering.

To add a shape of your own, add a line to `shapes` in the component: a path to follow, and a function that recognises it.

## A Hole That Grows

The frost is two things: a CSS blur on the content, and a pale layer over it. When you get the shape right, a mask cuts a hole in that layer.

CSS can't normally animate a size inside a gradient. `@property` tells the browser that `--gesture-gate-hole` is a percentage, and then it can grow from 0% to 100%, which is the farthest corner:

```css
@property --gesture-gate-hole {
	syntax: '<percentage>';
	inherits: false;
	initial-value: 0%;
}
```

Browsers without `@property` clear the frost all at once.

## People Who Can't Draw

Drawing needs a steady hand, and it's impossible with a screen reader, a switch or voice control. So there's always a button, and everyone can see it. It asks for a second press, which makes it as deliberate as drawing.

- Two presses less than half a second apart don't count, because that's usually an accidental double-click.
- Holding Enter down counts as one press.
- It waits twenty seconds for the second press, because some people need a while.
- Afterwards, keyboard focus moves to what was behind the frost.

## State Flow Diagram

```
                   right shape
  shut ──► drawing ───────────────────► open
   ▲ ▲        │                          ▲
   │ └────────┘ wrong shape,             │ press again
   │            or interrupted           │
   │                                     │
   └──────── "press again" ──────────────┘
     20 seconds      ▲
                     └── the button, from shut

  Setting open to false goes back to shut.
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `Snippet` | — | What's behind the frost. |
| `shape` | `'circle' \| 'tick'` | `'circle'` | What to draw. |
| `open` | `boolean` | `false` | Whether the frost has cleared. Use `bind:open` to follow it, or to close it again. |
| `label` | `string` | `'Draw a circle to open'` | The words above the pad. Left out, they match the shape. |
| `againLabel` | `string` | `'Not quite. Follow the dotted line.'` | Shown when the drawing isn't close enough. |
| `buttonLabel` | `string` | `'Open without drawing'` | The button for people who can't draw, or would rather not. |
| `confirmLabel` | `string` | `'Press the button again to open'` | Shown after the button's first press. |
| `color` | `string` | `'currentColor'` | Colour of the line you draw. Any CSS colour. |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `onUnlock={…}` | `bind:open` |
| `strokeColor` | `color` |
| `bypassLabel` | `buttonLabel`, which everyone can now see |
| `shape="check"` | `shape="tick"` |
| `shape="line"` | Gone. Scrolling past on a phone looks just like drawing a line, so it opened by accident. |
| `matcher` | Add your shape to `shapes` in the component. |
| `class` | Gone. Put the gate inside an element of your own, and style that. |
| `revealEffect`, `tolerance`, `strokeWidth`, `maxAttempts`, `onAttempt` | Gone. The dotted line now shows from the start, so nobody has to fail first to see it. |

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| JavaScript is turned off | There's no frost. People simply see what's inside. |
| JavaScript is on, but fails to load | The frost clears by itself after ten seconds. |
| The script arrives after that | The frost stays clear, so it never comes back over something people are reading. |
| Animations are turned off and the script fails to load | The frost stays. |
| Your site's CSS overrides `animation-delay` | The gate may open by itself as the page loads. |
| Someone scrolls past with a finger | The page scrolls, unless the finger starts on the pad. |
| Another finger or mouse button joins in, or the window changes | The drawing is thrown away. |
| Someone uses Tab or a screen reader | They can't reach what's inside until it opens. |
| You close the gate while keyboard focus is inside it | Focus is lost, because the content can't be used any more. Move focus somewhere sensible first, such as the button that closed it. |
| Someone prefers less motion | The frost clears at once. |
| The content is taller than the window | The pad stays on screen as you scroll. This needs parents without `overflow: hidden`. |
| The content is smaller than the pad | The gate keeps room for the pad, before and after, so nothing jumps. |

## Dependencies

None beyond Svelte 5. The component works with or without Tailwind.

## File Structure

```
src/lib/components/GestureGate.svelte     # the component
src/lib/components/GestureGate.md         # this guide
src/lib/components/GestureGate.test.ts    # tests for recognising shapes, and for the button
tests/gesture-gate.spec.ts                # tests in real browsers
src/routes/gesturegate/+page.svelte       # the demo page
```
