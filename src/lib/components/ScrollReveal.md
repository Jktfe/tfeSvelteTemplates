# ScrollReveal

## What Does It Do? (Plain English)

Wrap it around some cards, steps or pictures. Each one fades and slides into place as you scroll to it. Scroll slowly and it moves slowly. Scroll back up and it plays in reverse.

**ScrollReveal or OneByOne?** ScrollReveal follows your scrolling, so it's for things further down a page. For the title and buttons at the very top, use OneByOne, which runs by itself as soon as the page opens.

## How It Works (Pseudo-Code)

```
for each child, CSS watches where it is on screen
as it enters from the bottom, play the animation from start to finish
when the whole child is on screen, the animation is finished
if it leaves again, play the same animation backwards
```

## The Core Concept: Scrolling is the clock

A normal CSS animation runs on time: it starts, and half a second later it ends. `animation-timeline: view()` swaps the clock for the child's position on screen.

`animation-range` says which part of the journey counts. We use `entry`, which runs from the first pixel appearing at the bottom to the whole child being on screen. Finishing there matters: if it finished higher up, the last item on a page might never get there, and would stay half faded.

That is why this component has no scroll listeners, no observers and no code running as you scroll.

## Recipes

A grid of cards, with each neighbour a little later than the last:

```svelte
<ScrollReveal class="grid" stagger={20}>
	{#each cards as card (card.id)}
		<article>{card.title}</article>
	{/each}
</ScrollReveal>
```

Pictures that grow into place together:

```svelte
<ScrollReveal direction="scale" stagger={0}>
	<img src="/one.webp" alt="A harbour at dawn" />
	<img src="/two.webp" alt="The same harbour at dusk" />
</ScrollReveal>
```

## Browser Support

Scroll-driven animation reached the last of the main browsers in October 2026. In a browser without it, your content is simply there, with no movement. Nothing is hidden, and nothing waits for JavaScript.

## Moving From the Old Version

Movement now follows your scrolling, not a timer, so some props have changed:

- **`stagger`** was in milliseconds. It is now a number from 0 to 30, and anything higher counts as 30. Try `15`.
- **`duration`, `threshold`, `rootMargin` and `intensity`** are gone. Delete them.
- **`replay`** is gone, because scrolling back always plays in reverse.

## State Flow Diagram

```mermaid
stateDiagram-v2
    [*] --> BelowScreen
    BelowScreen --> Arriving : first pixel appears
    Arriving --> InPlace : whole child is on screen
    InPlace --> Arriving : scroll back up
    Arriving --> BelowScreen : last pixel leaves
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `direction` | `'up' \| 'down' \| 'left' \| 'right' \| 'scale' \| 'rotate'` | `'up'` | The way each child moves as it arrives. |
| `distance` | `number` | `48` | How far it travels, in pixels. Not used by `scale` or `rotate`. |
| `stagger` | `number` | `15` | How much later each neighbour starts, from 0 (together) to 30. |
| `class` | `string` | None | Classes for the wrapper, such as your grid. |
| `children` | `Snippet` | None | The elements to reveal. Each direct child moves on its own. |

## Edge Cases

- **Nothing moves?** Look for a parent with `overflow: hidden`. The browser treats it as the scrolling area, and it never scrolls. Use `overflow: clip` instead.
- **Already on screen when the page loads:** the child is in place from the start, with no flash.
- **Reduced motion:** everything is shown in place, with no animation.
- **Moving sideways** can make a narrow page scroll sideways. Put `overflow-x: clip` on a parent.
- **Short items** finish quickly, because they take less scrolling to come fully on screen.
- **Your own animations:** a child that already has a CSS animation should go inside a plain `<div>`, or one will replace the other.

## Dependencies

None beyond Svelte 5.

## File Structure

- `src/lib/components/ScrollReveal.svelte` is the component. Copy this one file.
- `src/lib/components/ScrollReveal.test.ts` checks what it passes to CSS.
- `tests/scrollreveal.spec.ts` checks the scrolling in a real browser.
