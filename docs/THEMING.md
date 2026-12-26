# Light and dark themes

A component should follow the nearest theme chosen by the visitor. With no explicit choice it follows the system. [SegmentedControl](../src/lib/components/SegmentedControl.svelte) shows how to do this in a single Svelte file.

## The recipe

Keep the following rules inside the component’s `<style>` block so copying the file is enough.

```css
/* A chosen theme beats the system setting, and the nearest one wins. */
.segmented { color-scheme: light dark; }
:global([data-theme='light']) .segmented { color-scheme: light; }
:global([data-theme='dark']) .segmented { color-scheme: dark; }
:global([data-theme='dark'] [data-theme='light']) .segmented { color-scheme: light; }

.segmented {
  --colour: var(--segmented-colour, light-dark(#fff, #5b6476));
  background: light-dark(#e6e8ec, #30343d);
  color: light-dark(#474e5a, #ccd1d9);
}
```

1. **Choose where it applies.** Replace `.segmented` with the part your component draws. `light dark` tells the browser to follow the system. Keep the rule off wrappers around the visitor’s own content so their fonts, colours and form controls still follow their page.
2. **Pair the colours.** In `light-dark()`, put the light value first and the dark value second. Give text a matching background so a dark strip stays readable on a white page. Check borders, shadows, hover and keyboard focus too.
3. **Let the page choose.** Svelte’s `:global()` lets the last three rules see a `data-theme` on the page or a wrapper. The final one handles a light section inside a dark page, where the two rules above it both match.

## Two rules that keep it working after a build

A new SvelteKit app uses Vite 8. Its production build rewrites `light-dark()` for older browsers. The dev server does not, so a mistake here only shows once the app is built.

- **Write `light dark`, `light` or `dark` in full.** `color-scheme: var(--anything)` removes every themed colour from the built app.
- **Keep colour variables on the same element as `color-scheme`, or inside it.** Set on a parent, they are blank.

For something outside that element, such as a focus ring around the visitor’s content, use `currentColor`.

## Nested themes

```svelte
<main data-theme="dark">
  <SegmentedControl label="View" {options} />
  <section data-theme="light">
    <SegmentedControl label="View" {options} />
  </section>
</main>
```

The first one is dark and the second is light. Remove the section’s attribute and both follow the page. Remove both attributes and they follow the system. The recipe covers one theme inside another, but not a third level.

## Brand and meaning

Keep a recognisable hue and adjust its shade when contrast calls for it. A blue such as `#2563eb` reads well on a light background, and needs a brighter `#60a5fa` on a dark one. Preserve explicit colours supplied by the caller. Pair status colours with text or icons so the meaning survives without colour.

## Customising a component

Use a named CSS variable for a colour people might change, and give it a default. SegmentedControl reads `--segmented-colour`, and uses its own colour if nobody has set one. Because the component only reads it, anything around it can set it.

```svelte
<div style="--segmented-colour: #6d28d9; --segmented-ink: #fff">
  <SegmentedControl label="View" {options} bind:value />
</div>
```

If a component sets its colours from the words around it, with `currentColor`, it needs none of this. [Tabs](../src/lib/components/Tabs.svelte) does that.

If your app uses a class for the switch, such as `.dark`, replace `[data-theme='dark']` with it in the component.

## Before handing over

- Paste the component into a fresh app without any theme CSS, then **build it** and open it with `vite preview`. Try both system settings.
- Choose the opposite theme with the page toggle. Check light inside dark and dark inside light, then remove the inner choice.
- Check the neighbouring component and a plain input inside caller content. Only the intended parts should change.
- Test focus, selection, hover and disabled states on desktop and phone. See [the shared control tests](../tests/control-themes.spec.ts).
- List the component’s colour variables and an override example in its guide.

## Earlier colour variables

These tables record the original colour choices. Use the recipe above when updating a component.

| Component | Patch shape | Tokens introduced | Surface and text colours | Brand or variant |
|-----------|-------------|-------------------|----------------|-------------------------|
| `Tooltip` | Greenfield (no prior CSS-var API) | 3 | `--tooltip-fg`, `--tooltip-bg`, `--tooltip-shadow` | *(none — Tooltip is all chrome)* |
| `Slider` | Partial-API extension (existing `--fill-color` / `--track-h` / `--thumb-size`) | 6 chrome | `--slider-track-bg`, `--slider-thumb-bg`, `--slider-label-fg`, `--slider-bubble-bg`, `--slider-bubble-fg`, `--slider-focus-ring` | `--fill-color` (variant accent) |
| `RatingStars` | Architectural migration (SVG `fill=` attribute → CSS class + `var()`) | 3 | `--rating-star-edge` | `--rating-star-filled` (brand gold) |

### Later adopters

| Component | Patch shape | Surface and text colours | Brand / semantic (stays) |
|-----------|-------------|----------------|--------------------------|
| `BadgePill` | Greenfield, per-tone token set | `--badge-fg`, `--badge-soft-bg`, `--badge-border`, `--badge-dismiss-hover-bg` | `--badge-solid-bg`, `--badge-solid-fg` |
| `AlertBanner` | Greenfield, per-variant token set | `--alert-bg`, `--alert-border`, `--alert-fg` (same hue, flipped lightness) | variant hue |
| `UploadDropzone` | One colour | paper, quiet words | `--dropzone-color` |
| `Editor` | Greenfield, one dialog | `--ed-surface`, `--ed-text`, `--ed-field`, `--ed-border`, `--ed-accent`, `--ed-problem` | the card colours in the preview |
| `FolderFiles` | Greenfield, two sibling roots (cabinet + dialog) | `--ff-cabinet`, `--ff-drawer`, `--ff-surface`, `--ff-tray`, `--ff-text`, `--ff-focus` | folder colours (from your data), `--ff-ink` |
| `Navbar` | Rebuilt with one root (the menu is inside the bar) | `--paper`, `--line` | `--navbar-color` (your own colour) |
| `Lightbox` | Rebuilt with one root. The viewer is dark in both themes, so pictures stand out | `--ml-surface`, `--ml-border` | none |
| `CodeBlock` | Prop-driven palette + new `theme="auto"` | whole `--cb-*` palette under `auto` | `terminal` variant, diff tints |
| `MeshGradient` | No-op — all brand, transparent host | *(none)* | palette colours |
| `Tabs` | Takes the colour of the words around it | none | `--tabs-colour` |
| `SegmentedControl` | Two colours | the row behind the choices, its words | `--segmented-colour`, `--segmented-ink` |
| `FilterChips` | Two colours | the chips' edges | `--filter-chips-colour`, `--filter-chips-ink` |
| `Pagination` | Greenfield | `--pagination-fg`, `-bg`, `-border`, `-hover-bg`, `-muted`, `-disabled-bg`, `-ellipsis` | `--pagination-active-*`, `--pagination-focus-ring` |
| `Avatar` | Simple-additive (one chrome token) | `--avatar-ring` | initials palette, `--avatar-status-*` |
| `PinInput` | Greenfield | `--pin-ink` | None |
| `ToastNotification` | Rebuilt with one root, and it carries its theme into other people's dialogs | `--paper`, `--ink` | `--kind` |
| `KbdShortcut` | Takes the colour of the words around it | none | none |
| `MagnetGrid` | Dots take the colour of the words around them | none | none |
| `Card` | Takes the colour of the words around it | none | `--card-paper` |
| `ProgressBar` | Two colours that show up on light and dark, and the words around it | none | `--progress-colour` |
| `StatCard` | Greenfield | `--stat-bg`, `--stat-border*`, `--stat-muted`, `--stat-value-fg`, `--stat-subtle` | sentiment hue (lightness lifts on dark) |
| `CopyButton` | Greenfield | `--copy-bg`, `--copy-fg`, `--copy-border*`, `--copy-bg-*`, `--copy-success-bg/fg` | `--copy-focus-ring`, `--copy-success-border` |
