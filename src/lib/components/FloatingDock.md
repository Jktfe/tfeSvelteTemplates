# FloatingDock

A row of bottom links for a phone that doubles as a magnifying dock on a computer.

## What Does It Do? (Plain English)

Give each destination a short title, an icon and an address. The title stays under the icon so you can decide where to tap. Pass the current address to underline its name and tell a screen reader which page is open.

```svelte
<script lang="ts">
  import FloatingDock from './FloatingDock.svelte';

  const items = [
    { id: 1, title: 'Home', icon: 'H', href: '/' },
    { id: 2, title: 'Keys', icon: 'K', href: '/keys' },
    { id: 3, title: 'Hats', icon: 'T', href: '/hats' }
  ];
</script>

<FloatingDock {items} activeHref="/keys" />
```

In SvelteKit, import `page` from `$app/state` and use `activeHref={page.url.pathname}` for paths like these. If your links use query strings, include them in the address you pass too.

### Your own icons

An icon can be a letter, or a snippet that draws your own picture. Keep the picture decorative and about one em square. The visible title names the link.

```svelte
{#snippet hat()}
  <img src="/hat.svg" alt="" width="24" height="24" />
{/snippet}

<FloatingDock items={[{ id: 3, title: 'Hats', icon: hat, href: '/hats' }]} />
```

## How It Works (Pseudo-Code)

1. Put an ordinary link in the dock for each item.
2. Mark the matching link with `aria-current="page"`.
3. Grow the icon under the mouse and, a little less, its neighbours. CSS uses `:has(+ a:hover)` to find the link just before the one under the mouse.
4. Grow the focused icon when you move with the keyboard. Leave all the links in place.

## State Flow Diagram

Follow a link → the address changes → your page passes the new address → the underline moves.

## Props Reference

| Prop | What to pass |
| --- | --- |
| `items` | An array of links. Give each a unique string or number as its `id`, a title, an icon and an address (`href`). |
| `activeHref` | Optional exact match for one address. Leave it out for no underline. |
| `magnification` | From 1 for still icons to 2 for double size (the default). |
| `class` | Extra classes for the navigation bar. |

## Edge Cases

The dock is fixed above the phone’s home bar. Leave room at the end of your page so the last line can scroll clear. For keyboard users, leave the same space when scrolling to a focused control.

```css
main { padding-bottom: calc(9rem + env(safe-area-inset-bottom)); }
html { scroll-padding-bottom: calc(9rem + env(safe-area-inset-bottom)); }
```

Five short names fit at 320px. Swipe sideways for longer lists. Keep names short enough to fit on one screen. Reduced motion switches off all growth. An empty list hides the dock.

## Coming from the old version

Supply your own items and give each a real address. The sample links and the fallback to `#` are gone. Remove `distance`. The two nearest neighbours now grow halfway to the chosen scale, which tops out at 2.

## Dependencies

Only Svelte 5. The dock works without a router or a mouse listener.

## File Structure

Copy `FloatingDock.svelte`. It also exports the types `FloatingDockItem` and `FloatingDockProps`.
