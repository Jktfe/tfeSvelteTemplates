# InteractiveCards

## What Does It Do? (Plain English)

Show a fan of pictures. Scroll to send them diagonally across the page, or pick one to see it enlarged with its title. Press Escape or choose **Back to collection** to return to the picture you picked.

Put the gallery directly in the page flow. An ancestor with scrolling or hidden overflow can stop the sticky gallery following the window.

```svelte
<script lang="ts">
  import InteractiveCards from './InteractiveCards.svelte';

  let last = $state('');
  const projects = [
    { title: 'Last train', image: '/train.jpg', artist: 'Kit Lee' },
    { title: 'First light', image: '/dawn.jpg' },
    { title: 'Home', image: '/door.jpg' }
  ];
</script>

<h1>The journey home</h1>
<InteractiveCards {projects} onSelect={(painting) => last = painting.title} />
{#if last}<p>Last viewed — {last}</p>{/if}
```

## How It Works (Pseudo-Code)

1. Measure the visible stage and arrange the pictures around its centre.
2. Use the first fifth of the scroll to straighten the fan into a diagonal line.
3. Move each picture along the line. Once it leaves the frame, bring it back at the other end.
4. When someone chooses a picture, focus its button and open a native dialog. The browser handles Escape and focus return.

Each position comes straight from scroll progress. There is no animation loop. The gallery skips scroll measurements while offscreen or in a hidden tab.

## State Flow Diagram

```text
Static grid → Fan ↔ Diagonal line
               ↓        ↓
             Selected picture
                     ↓
            Back to its button
```

## Props Reference

| Prop | Default | Purpose |
| --- | --- | --- |
| `projects` | Required | Each needs a title. Add an `image` URL; without one it shows a coloured tile. `artist` and `accent` colour are optional. |
| `scrollHeight` | `300vh` | Total height of the scrolling section. Use more than one viewport for movement. |
| `onSelect` | Unset | Remember the last picture viewed on your page when the dialog opens. |

### Moving from the shop version

| Previous setting | What to do now |
| --- | --- |
| `projects` | Keep `title`, `image`, `artist` and `accent`. Remove IDs and shop fields from the gallery data. Keep prices, sizes and purchasing in your own shop. |
| `headline`, `subheading` | Put your heading and introduction above the gallery. |
| `testimonials`, `InteractiveCardsTestimonial` | Render your own reviews and awards below it. |
| `roomImage`, `frameImage`, `wallImageLight`, `wallImageDark` | Remove these props. The dialog displays the picture itself. |
| `scrollHeight` | Set `500vh` explicitly for the previous scroll distance. |

## Edge Cases

- Tab moves through the pictures. Keyboard focus brings an out-of-frame picture into view. Enter or Space opens it.
- One or two pictures stay still. With reduced motion, up to nine stay in a fan and larger collections use a grid.
- Without JavaScript the pictures and captions form a static grid.
- A missing image shows its title instead. An empty list shows “No pictures to show.”

## Dependencies

Svelte 5 only. Supply your own images. The component is MIT; the demo’s photographs are under the [Unsplash licence](https://unsplash.com/license), so swap them for yours.

## File Structure

- `InteractiveCards.svelte` contains the layout, gallery and dialog. Copy this file to use the component.
- `static/img/photos/CREDITS.md` and `static/img/cardstack/README.md` credit the demo’s photographs.
- `InteractiveCards.test.ts` and `interactiveCards/geometry.test.ts` check behaviour and placement.
