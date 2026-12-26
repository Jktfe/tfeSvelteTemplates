# ConfettiBurst

## What Does It Do? (Plain English)

ConfettiBurst throws confetti when something deserves it. It can burst from a button, or from the middle of the screen, and it can throw emoji instead of paper.

It's decoration. Say what happened in words as well, so nobody misses the news.

## How It Works (Pseudo-Code)

```
when you call fire():
  find the middle of the element, or of the screen
  for each piece, pick a random angle, speed and spin
  put them all in a layer on top of the page
  CSS flies them up, across and down again
  after 3.5 seconds, take the layer away
```

## The Core Concept: Two Animations Make a Curve

Throw a ball, and it goes across steadily while gravity pulls it up and down. Each piece does the same, with one animation for each direction.

```css
animation:
  across cubic-bezier(0.1, 0.8, 0.3, 1) both,
  up-and-down both;
```

`across` moves the `translate` property, and `up-and-down` moves `transform`. They're separate properties, so the browser adds them together, and the piece travels in a curve.

## Always on Top

Each burst is a `popover`. The browser draws popovers above everything else on the page, including an open `<dialog>`. Clicks go straight through it.

## State Flow Diagram

```
          fire()                      3.5 seconds later
nothing ─────────► a burst is flying ─────────────────► nothing
                     │        ▲
                     └────────┘
              fire() again adds another
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `count` | `number` | `100` | How many pieces to throw each time. |
| `colors` | `string[]` | gold, cream, red, green and blue | The colours of the paper. |

And one function, which you call yourself:

| Function | What it does |
|----------|--------------|
| `fire()` | Bursts from the middle of the screen. |
| `fire(element)` | Bursts from the middle of that element. |
| `fire(element, ['🧦'])` | Throws those emoji instead of paper. |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `palette` | `colors` |
| `fire({ origin: { x, y } })` | `fire(element)`. It works for the keyboard too, because it doesn't need a pointer. |
| `fire({ palette })` | Use a second ConfettiBurst with its own `colors`. |
| `spread`, `velocity`, `gravity`, `duration` | Gone. It's tuned to look right, and to fit the screen. |
| `onComplete` | Gone. Put your code after `fire()`. |
| `ariaLabel` | Gone. Screen readers skip the confetti, so say what happened in your own words. |
| `class` | Gone. |
| `generateParticles` and the other helpers | Gone. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Someone prefers less motion | Nothing flies. |
| You call it again before the last burst has landed | You get both. |
| A dialog is open | The confetti is on top of it. |
| The page scrolls while it's falling | The confetti stays with the screen. |
| The browser is too old for popovers | It still works, but an open dialog may cover it. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/ConfettiBurst.svelte   # the component
src/lib/components/ConfettiBurst.md       # this guide
src/lib/components/ConfettiBurst.test.ts  # unit tests
tests/bursts.spec.ts                      # tests in real browsers
src/routes/confettiburst/+page.svelte     # the demo page
```
