# Navbar — Technical Logic Explainer

## What Does It Do? (Plain English)

It's the bar at the top of your site, with your name, your links and a menu. When there's room, your links sit in the bar. When there isn't, they move into a menu that slides in from the side.

*Think of it as a coat rack by the door. Everyday coats hang where you can see them, and the rest go in the cupboard.*

## How It Works (Pseudo-Code)

```
state:
  space  = how wide the gap for links is
  needed = how wide the links are

  fits = the links need no more than the space

always:
  the links are in the bar, but hidden if they don't fit
  every link is also in the menu

show the menu button when:
  the links don't fit, or some of them are in groups

in the menu:
  open the group that has the current page in it
  close after a click on a link, or outside the menu, or when the page changes
```

## The Core Concept: Will the Links Fit?

Many sites swap to a menu at a fixed width, such as 768px. That goes wrong when somebody adds a sixth link, or makes their text larger.

Navbar measures instead. `bind:clientWidth` gives it the space, and `bind:offsetWidth` gives it the width of the links. Svelte keeps both up to date when the window, the words or the text size change.

The links have to stay on the page to be measured. When they don't fit, they wrap onto a second row that's cut off, so nobody sees them. That's plain CSS, so nothing jumps while the JavaScript is loading. Then `visibility: hidden` makes the keyboard and screen readers skip them too.

## The Browser Looks After the Menu

The menu is a native `<dialog>`. The browser keeps the keyboard inside it, closes it on Escape, and goes back to the menu button afterwards. We don't need any code for that.

The groups are native `<details>`. They all share a `name`, so opening one closes the others.

The button has `command="show-modal"`, which opens the menu before any JavaScript has arrived. In browsers that don't know `command`, a line of JavaScript opens it.

## Recipes

*In SvelteKit, on every page.* Put it in `src/routes/+layout.svelte`:

```svelte
<script lang="ts">
  import Navbar from '#lib/components/Navbar.svelte';
  import { page } from '$app/state';

  let { children } = $props();

  const links = [
    { label: 'Shops', href: '/shops' },
    { label: 'Things to do', href: '/things-to-do' }
  ];
</script>

<Navbar name="Nether Wobbling" {links} current={page.url.pathname} />

{@render children()}
```

Use the same `links` list in Sidebar and Navbar. A group holds plain links, one level deep. Empty groups are skipped. Icons are optional and only Sidebar displays them.

*With a group of links.* Give an item `links` instead of an `href`:

```ts
{ label: 'The goose', links: [{ label: 'Report a goose', href: '/goose/report' }] }
```

*With a logo and your own button:*

```svelte
<Navbar name="Nether Wobbling" {links}>
  {#snippet logo()}<img src="/logo.svg" alt="" width="28" height="28" />{/snippet}
  <button type="button" onclick={openSearch}>Search</button>
</Navbar>
```

*In your own colour.* Set it on whatever Navbar is inside:

```css
body {
  --navbar-color: rebeccapurple;
}
```

This website adds search, a theme button and signing in. It's all in [`src/routes/SiteHeader.svelte`](https://github.com/Jktfe/tfeSvelteTemplates/blob/main/src/routes/SiteHeader.svelte).

## Browser Support

| In older browsers | What happens |
|---|---|
| No `command` (before about 2025) | The menu needs JavaScript to open. |
| No shared `name` on `<details>` (before about 2024) | Several groups can be open at once. |
| No `overlay` | The menu slides in, but closes without sliding out. |
| No `light-dark()` (before about 2024) | The bar has no colours of its own. |

## State Flow Diagram

```
             the links fit
  [in the bar] ◀─────────▶ [behind the button]
             they don't fit        │
                                   │ click the button
                                   ▼
                              [menu open]
                                   │
     Escape, ✕, a link, or a click outside
                                   ▼
                             [menu closed]
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `name` | `string` | required | The name of your site. It links to your home page. |
| `links` | `NavItem[]` | required | Your links, in order. |
| `current` | `string` | `''` | The page people are on, such as `'/about'`. Its link is marked. |
| `logo` | `Snippet` | none | A picture to go before the name. |
| `home` | `string` | `'/'` | Where your home page is. |
| `children` | `Snippet` | none | Anything else for the bar, such as a search button. |

Each `NavItem` has:

| Field | Type | Description |
|-------|------|-------------|
| `label` | `string` | The words people see. |
| `href` | `string` | Where it goes. |
| `links` | `NavItem[]` | For a group, the links inside it. Leave out `href`. |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `menuCategories={[{ name, items }]}` | `links={[{ label, links }]}` |
| `active: true` on an item | `current="/its-address"` on Navbar |
| `menuItems` | `links` |
| `logoText`, `logoHref` | `name`, `home` |
| `logoIcon`, `logoSrc`, `logoAlt` | The `logo` snippet |
| `onSearchClick`, `onThemeToggle`, `theme`, `githubUrl`, `searchLabel` | Your own buttons, between `<Navbar>` and `</Navbar>` |
| `isAuthConfigured`, `authUser`, `showAuthOfflineBadge` | The same. `SiteHeader.svelte` shows how we do it. |
| `currentPageTitle` | Gone. It did nothing. |
| `icon` on items | Gone. Put it in the `label` if you'd like one. |
| The search box inside the menu | Gone. `CommandK` does it better. |
| `--navbar-bg` and the other colours | `--navbar-color` |

The menu now slides in from the right, next to its button.

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| A very long site name on a phone | It's cut short with "…". The menu shows more of it. |
| Very large text on a small phone | The buttons move to a row of their own. |
| You're on a page that isn't in `links` | Nothing is marked, and every group starts closed. |
| A page inside another, such as `/shops/string` | Only an exact match is marked. Pass `current="/shops"` to mark the shop. |
| A group inside a group | It isn't supported. Keep groups one level deep. |
| JavaScript is off or late | Links that fit are in the bar, and newer browsers can still open the menu. |
| Someone presses Back with the menu open | The menu closes, as long as you pass `current`. |
| `links` is empty | There's no menu button. |
| Every link fits, and there are no groups | The menu button is there until the JavaScript arrives, and then goes. |
| Someone prefers less movement | The menu appears without sliding. |

## Dependencies

- **Svelte 5.x** — it uses runes, snippets and bindings.

Nothing else.

## File Structure

```
src/lib/components/Navbar.svelte        the component
src/lib/components/Navbar.md            this guide
src/lib/components/Navbar.test.ts       unit tests
src/routes/navbar/+page.svelte          the demo
src/routes/navbar/sandbox/+page.svelte  the village inside it
src/routes/SiteHeader.svelte            how this website uses it
tests/navbar.spec.ts                    browser tests
```
