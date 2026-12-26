# BeforeAfter

## What Does It Do? (Plain English)

BeforeAfter shows two pictures in one frame, with a line down the middle. Drag the line to see more of one and less of the other. It's good for a tidied room, a repaired photo, or a holiday cottage that didn't look like the advert.

## How It Works (Pseudo-Code)

```
put the "after" picture on top of the "before" picture
cut the top one off at the line
put an invisible slider over both

when the slider moves:
  move the line to match
```

## The Core Concept: An Invisible Slider

The browser already has something you can drag from 0 to 100: `<input type="range">`. So we stretch one over the pictures and make it see-through.

That gives us dragging, tapping, arrow keys, Page Up, Page Down, Home and End, and something screen readers understand. None of it is our code.

One detail is easy to miss. A slider's thumb stops half its own width from each end, so the line could never reach the edges. We make the slider one thumb wider than the pictures, and the sum comes out right.

## CSS Does the Cutting

The slider's number goes into a CSS variable, `--line`. Two things read it:

```css
.after { clip-path: inset(0 0 0 var(--line)); } /* cut this much off the left */
.line  { left: var(--line); }
```

Only the top picture needs cutting, because it's already covering the bottom one. Each label belongs to its picture, so it disappears along with it.

## State Flow Diagram

```
  drag, tap or press a key            something else on your page
              │                                   │
              ▼                                   ▼
        ┌───────────┐       bind:position   ┌──────────┐
        │  slider   │ ◄───────────────────► │ position │
        └───────────┘                       └──────────┘
                                                  │
                                                  ▼
                                    --line: the cut and the line
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `before` | `string` | Needed | The picture on the left. |
| `after` | `string` | Needed | The picture on the right. |
| `beforeAlt` | `string` | Needed | What's in the left picture, for people who can't see it. |
| `afterAlt` | `string` | Needed | What's in the right picture, for people who can't see it. |
| `beforeLabel` | `string` | `'Before'` | The words in the left corner. |
| `afterLabel` | `string` | `'After'` | The words in the right corner. |
| `position` | `number` | `50` | Where the line is, from 0 (far left) to 100 (far right). You can bind to it. |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `beforeImage`, `afterImage` | `before`, `after` |
| `beforeAlt`, `afterAlt` | The same, but you now have to write them |
| `initialPosition={25}` | `position={25}` |
| `onChange` | `bind:position` |
| `width` | Gone. It fills whatever is around it. |
| `aspectRatio` | Gone. It takes the shape of the "before" picture. |
| `disabled` | Gone. A comparison you can't move is just a picture. |
| `dividerColor`, `dividerWidth`, `handleSize`, `handleColor` | Gone. Change `.line` and `svg` in the styles. |
| `class` | Gone. Put your class on something around it. |
| No labels unless you ask | Labels say "Before" and "After" unless you change them |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| The pictures are different shapes | The frame takes the shape of the "before" picture. The other one is cropped to fit. |
| The "after" picture is partly see-through | The "before" picture shows through it. |
| Someone swipes up or down on a phone | The page scrolls as usual, and the line goes back to where it was. |
| Someone on an iPhone taps away from the line | Some versions only let you drag the line itself. You can hold it anywhere from top to bottom. |
| The pictures are still loading | It saves a 3 by 2 space. If your pictures are another shape, the page moves a little when they arrive. |
| The page is in another language | Change the words "Slide between" and "and" in the slider's `aria-label`. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/BeforeAfter.svelte   # the component
src/lib/components/BeforeAfter.md       # this guide
src/lib/components/BeforeAfter.test.ts  # unit tests
tests/beforeafter.spec.ts               # tests in real browsers
src/routes/beforeafter/+page.svelte     # the demo page
```
