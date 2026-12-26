# Tooltip

## What Does It Do? (Plain English)

Shows a short hint next to a button, link or field when someone hovers over it or reaches it with the Tab key. Use it for extra detail, such as a keyboard shortcut. Do not put anything essential in it, because people can miss it.

## How It Works (Pseudo-Code)

```
on hover or keyboard focus, open the tip
when both have gone, or on Escape, close it
CSS waits for the delay, then fades the tip in
CSS places it beside the button, and flips it if there is no room
```

## The Core Concept: The browser does the hard parts

Tooltips used to need a lot of JavaScript: timers for the delay, measuring to find a position, and more measuring to stay on screen. Three newer browser features replace all of it.

- **`popover`** lifts the tip into the "top layer", above everything else on the page. A parent with `overflow: hidden` cannot cut it off, and you never need a big `z-index`.
- **Anchor positioning** ties the tip to its button. `position-area: top` means "sit above it". `position-try-fallbacks: flip-block` means "if that does not fit, try the other side".
- **CSS transitions** wait before they start. The show delay is a `transition-delay`, so there are no timers to start, cancel or clean up. The popover closes once the fade has finished, so the tip stays in place while it fades.

## Recipes

A keyboard shortcut:

```svelte
<Tooltip>
	{#snippet tip()}Save <kbd>Ctrl S</kbd>{/snippet}
	<button>Save</button>
</Tooltip>
```

Your own colours, for every tooltip inside an element:

```css
.toolbar {
	--tooltip-bg: #1e3a8a;
	--tooltip-fg: white;
}
```

## Browser Support

Anchor positioning reached the last of the main browsers in December 2026. Older browsers still show every tip, more simply:

- **With `popover` but no anchor positioning:** a caption at the bottom of the screen.
- **With neither:** just above the button. A parent with `overflow: hidden` can cut it off.

## State Flow Diagram

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Waiting : hover or focus
    Waiting --> Closed : leave before the delay ends
    Waiting --> Open : delay ends
    Open --> Closed : neither hovered nor focused, or Escape
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` | `''` | The hint, as plain text. |
| `tip` | `Snippet` | None | The hint as markup. Used instead of `text`. |
| `placement` | `'top' \| 'right' \| 'bottom' \| 'left'` | `'top'` | Preferred side. It flips if there is no room. |
| `showDelay` | `number` | `200` | Wait before showing, in milliseconds. |
| `hideDelay` | `number` | `0` | Wait before hiding, in milliseconds. |
| `id` | `string` | Generated | The tip's `id`. |
| `class` | `string` | None | Extra classes on the wrapper. |
| `children` | `Snippet` | None | The button, link or field to describe. |

## Edge Cases

- **Icon-only buttons** still need their own `aria-label`. The tooltip adds a description; it does not name the button.
- **Disabled buttons** cannot be reached with Tab, so keyboard users will not see their tooltip.
- **Touch screens** have no hover, so a quick tap does not show the tip. This is why it must never hold anything essential.
- **Clicking with a mouse** does not pin the tip open. Only keyboard focus keeps it there after the pointer leaves.
- **Moving onto the tip** keeps it open, so people using screen magnifiers can read all of it.
- **Reduced motion** removes the fade and keeps the delay.
- **No little arrow.** An arrow would point the wrong way whenever the tip flips.

## Dependencies

None beyond Svelte 5.

## File Structure

- `src/lib/components/Tooltip.svelte` is the component. Copy this one file.
- `src/lib/components/Tooltip.test.ts` checks the wiring.
- `tests/tooltip.spec.ts` checks placement in a real browser.
