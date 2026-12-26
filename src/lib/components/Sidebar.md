# Sidebar — Technical Logic Explainer

## What Does It Do? (Plain English)

It is the menu down the left-hand side of an app. Each link has an icon and a name, and the page you are on is highlighted. One click folds it to a narrow strip, with a small word under each icon.

Links can be put into groups that open and close. On a phone there is no room for a sidebar, so you get a menu button instead, and the same links slide in over the page.

## How It Works (Pseudo-Code)

```
when the arrow at the top is clicked:
  fold or unfold

for each item:
  if it has links: a group, open if the current page is inside
  otherwise:          a link, highlighted if it is the current page

when a folded group is clicked:
  unfold the sidebar and open the group

on a phone, when the menu button is tapped:
  dialog.showModal()
when a link is chosen, the page changes, the screen widens,
or on Esc, ✕ or a tap outside:
  close it
```

## Telling It Which Page You Are On

Use the same `links` list in Navbar and Sidebar. A group contains plain links, one level deep. Empty groups are skipped. Sidebar displays optional icons, Navbar displays the words.

Coming from the earlier version, rename `items` to `links` and each group’s `children` to `links`. Keep `activeHref` for Sidebar and use `current` in Navbar.

Give `activeHref` the address of the current page. In SvelteKit that is one line:

```svelte
<script>
  import { page } from '$app/state';
</script>

<Sidebar {links} activeHref={page.url.pathname} />
```

It has to match the item's `href` exactly. The match also opens the group that contains it.

## Where to Put It

Put the sidebar and your page next to each other:

```svelte
<div class="app">
  <Sidebar {links} />
  <main>…</main>
</div>

<style>
  .app { min-height: 100dvh; }
  @media (min-width: 641px) { .app { display: flex; } }
</style>
```

The sidebar is as tall as the screen and stays there while your page scrolls. Up to 640px wide the box is not a row any more, so the menu button sits above your page and never covers it.

## Remembering the Fold

The sidebar does not remember by itself. A cookie is a small note the browser sends to your site with every visit, so the server can draw the menu the right way round first time. These two files are all it takes.

`src/routes/+layout.server.js`:

```js
export const load = ({ cookies }) => ({ menuFolded: cookies.get('menuFolded') === 'yes' });
```

`src/routes/+layout.svelte`:

```svelte
<script>
  import { page } from '$app/state';
  import Sidebar from '#lib/components/Sidebar.svelte';

  let { data, children } = $props();
  let collapsed = $derived(data.menuFolded);

  $effect(() => {
    document.cookie = `menuFolded=${collapsed ? 'yes' : 'no'}; path=/; max-age=31536000; SameSite=Lax`;
  });

  const links = [{ label: 'Home', href: '/' }];
</script>

<div class="app">
  <Sidebar {links} activeHref={page.url.pathname} bind:collapsed />
  <main>{@render children()}</main>
</div>

<style>
  @media (min-width: 641px) { .app { display: flex; min-height: 100dvh; } }
</style>
```

It needs a server, so it will not work on pages built ahead of time (prerendered).

## What the Browser Does for Us

- **Groups** are `<details>` elements. The browser opens and closes them, handles the keyboard and tells screen readers.
- **The phone menu** is a `<dialog>`. It keeps focus inside, closes on Esc and gives focus back to the menu button. It also covers the whole page, even if the sidebar sits inside a small box.
- **Opening it without JavaScript** works in newer browsers, because the button says `command="show-modal"`.

## Theming

It follows `data-theme` on the page or a surrounding section, and the system setting when there is neither. See [Theming](../../../docs/THEMING.md). Set any of these on `body .sidebar.sidebar`:

| Token | Light | Dark |
| --- | --- | --- |
| `--sb-bg` | `#ffffff` | `#14161c` |
| `--sb-fg` | `#1f2430` | `#e7eaf0` |
| `--sb-border` | `#e6e8ec` | `#2b303b` |
| `--sb-accent` | `#4f46e5` | `#818cf8` |

## State Flow Diagram

```
  wide screen                               phone (up to 640px)

           arrow                                   menu button
  UNFOLDED ─────► FOLDED                    CLOSED ───────────► OPEN
     ▲               │                        ▲                  │
     └───────────────┘                        └──────────────────┘
      arrow, or a group                        link, ✕, Esc, Back,
                                               or a tap outside
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `links` | `SidebarItem[]` | required | Each entry needs a `label` and either an `href` or a group of `links`. An `icon` is optional: a snippet that draws your own, or a character. |
| `activeHref` | `string` | `''` | The page you are on now. |
| `title` | `string` | `'Menu'` | The heading, and the menu's name for screen readers. |
| `collapsed` | `boolean` | `false` | Bindable. Folds the sidebar to a narrow strip. |

## Edge Cases

- **An item with no icon:** it shows the first letter of its name in a circle.
- **A long name:** it wraps onto more lines. The folded strip grows with the visitor's text size.
- **Groups inside groups:** only one level is shown.
- **Older browsers:** the phone menu needs JavaScript, and slides without the smooth exit.
- **Reduced motion:** nothing slides.

**Moving from the old version:** `storageKey`, `mobileOpen` and `ariaLabel` have gone, and so have `--sb-muted`, `--sb-hover`, `--sb-active-bg` and `--sb-active-fg`. See Remembering the Fold above; `title` now names the menu.

## Dependencies

None.

## File Structure

```
src/lib/components/
  Sidebar.svelte               # the component
  Sidebar.md                   # this guide
  Sidebar.test.ts              # links, groups, folding and the phone menu
tests/sidebar.spec.ts          # sizes, taps, no-script and themes in a real browser
src/routes/sidebar/+page.svelte  # the demo
```
