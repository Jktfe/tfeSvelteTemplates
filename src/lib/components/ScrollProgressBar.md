# ScrollProgressBar — Technical Logic Explainer

## What Does It Do? (Plain English)

ScrollProgressBar is a thin bar along the edge of the window that fills as you read down the page. At the top of the page it's empty, halfway down it's half full, and at the end it reaches the other side.

It suits long pages, such as articles, guides and stories. It can also follow a scrolling box inside a page.

## How It Works (Pseudo-Code)

```
draw a bar across the full width of the window
hide all of it

as the reader scrolls:
  uncover the same share of the bar as the share of the page they've passed

if the browser can tie an animation to scrolling:
  CSS does this
otherwise:
  a small script does it on each scroll, and when the page changes size
```

## The Core Concept: An Animation That Runs on the Scrollbar

A CSS animation normally runs on a clock: start now, finish in two seconds. `animation-timeline` lets it run on the scrollbar instead. The top of the page is the start of the animation, and the bottom is the end.

```css
.bar {
	animation: fill linear both;
	animation-timeline: scroll(root); /* root means the whole page */
}

@keyframes fill {
	from {
		clip-path: inset(0 100% 0 0); /* hide everything */
	}
	to {
		clip-path: inset(0 0 0 0); /* hide nothing */
	}
}
```

The browser keeps the bar exactly in step with the page, and no JavaScript runs as you scroll.

The bar never changes size. `clip-path` only changes how much of it you can see, so a gradient is uncovered instead of being squashed.

## Following a Box

To follow a scrolling box, put the bar directly inside it:

```svelte
<div style="height: 20rem; overflow-y: auto">
	<ScrollProgressBar follow="box" />
	<p>A long story…</p>
</div>
```

The bar sticks to the top of the box as the words move under it. For a bar along the bottom, use `position="bottom"` and put it last in the box.

## State Flow Diagram

```
   top of the page      halfway            the end
   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐
   │              │   │███████       │   │██████████████│
   └──────────────┘   └──────────────┘   └──────────────┘
          ◄──────── scroll either way ────────►
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `follow` | `'page' \| 'box'` | `'page'` | Follow the whole page, or the scrolling box you put the bar in. |
| `position` | `'top' \| 'bottom'` | `'top'` | Which edge the bar sits on. In a box, put the bar first for `top` and last for `bottom`. |
| `color` | `string` | `'#6366f1'` | Any CSS colour or gradient. |
| `height` | `string` | `'4px'` | Thickness, as any CSS length. |

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| The page is too short to scroll | The bar stays empty. |
| The page grows, for example when pictures load | The bar moves to match. |
| The page reads from right to left | The bar fills from the right. |
| Someone uses a screen reader | It skips the bar. A number that changes with every scroll would only get in the way. |
| Someone prefers less motion | The bar still works. It moves only when they scroll, and never by itself. |
| Something covers the bar | The bar has a `z-index` of 9999. Anything higher, or a full-screen dialog, goes on top. |
| The page is printed | The bar is left out. |

## Dependencies

None beyond Svelte 5. The component works with or without Tailwind.

## File Structure

```
src/lib/components/ScrollProgressBar.svelte     # the component
src/lib/components/ScrollProgressBar.md         # this guide
src/lib/components/ScrollProgressBar.test.ts    # tests for older browsers' script
tests/scroll-progress.spec.ts                   # tests in real browsers
src/routes/scrollprogressbar/+page.svelte       # the demo page
```
