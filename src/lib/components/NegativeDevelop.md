# NegativeDevelop

## What Does It Do? (Plain English)

Let a photograph appear like a print in a darkroom. It starts as a blurred negative with inverted colours. As it comes into view, the colours settle into the original picture.

## How It Works (Pseudo-Code)

```
watch for the photo to enter view
remember when it first reaches the visibility threshold
remember when the file finishes loading
once both are true, let CSS develop the picture
with reduced motion, show the original directly
```

## The Core Concept: Two events can arrive in either order

Think of two tick boxes. The browser ticks one when the picture loads and the other when enough of it has entered view. A browser feature called `IntersectionObserver` watches for the second tick. If you reach the picture on a slow connection, it remembers that visit while the file downloads.

When both boxes are ticked, CSS starts with inverted colours and gradually removes the filter. The browser handles the timing, so the component needs no timer.

## Recipes

Copy `NegativeDevelop.svelte` into `src/lib/components/`. Try this in `src/routes/+page.svelte`.

```svelte
<script lang="ts">
	import NegativeDevelop from '../lib/components/NegativeDevelop.svelte'
</script>

<NegativeDevelop
	src="/pier.jpg"
	alt="Two gulls perched on the pier railing"
	duration={1600}
	threshold={0.3}
/>
```

Save a photo as `static/pier.jpg` and describe your own image in `alt`. Place the example below the first screen, then scroll down to see the 1.6-second transition.

## State Flow Diagram

```mermaid
stateDiagram-v2
    [*] --> Waiting
    Waiting --> Loaded : image loads first
    Waiting --> Seen : visible first
    Seen --> Developing : image loads
    Loaded --> Developing : visible
    Developing --> Original : CSS animation ends
```

## Props Reference

| Prop | Type | Default | Purpose |
| --- | --- | --- | --- |
| `src` | string | Required | Image URL. |
| `alt` | string | Required | Text equivalent of the image. Use an empty string for decoration. |
| `duration` | number | 2500 | Transition time in milliseconds. |
| `threshold` | number | 0.2 | Fraction of the image used for visibility notifications, from 0 to 1. |
| `class` | string | Empty | Extra classes on the wrapper. |

## Edge Cases

- Changing `src` starts fresh with a new image and observer.
- A threshold of 1 requires the entire picture to fit on screen. For a tall portrait, use a smaller fraction such as 0.2.
- If the file fails to load, the placeholder disappears so the browser can show the alternative text.

## Dependencies

Svelte 5 and the browser’s `IntersectionObserver` API. Supply your own image.

## File Structure

- `src/lib/components/NegativeDevelop.svelte` contains the component.
- `src/lib/components/NegativeDevelop.md` contains this guide.
