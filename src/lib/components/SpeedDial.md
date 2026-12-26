# SpeedDial

## What Does It Do? (Plain English)

SpeedDial keeps a few related actions behind one button. In a message composer, **Attach** can open **Photo**, **Document** and **Link** in an arc just above your thumb. The labels stay visible as long as the dial is open, including on touch screens.

Copy `SpeedDial.svelte` to `src/lib/components/` and paste the example from the demo page. That example uses `#lib` for SvelteKit 3; change it to `$lib` on SvelteKit 2.

## How It Works (Pseudo-Code)

```text
when the trigger is pressed, toggle isOpen
when opening via the trigger, focus it so Escape works in Safari too
when open, set each action's position and stagger its arrival
when an action is pressed, close, return focus and run the callback
when Escape is pressed within the dial, close and return focus
when the pointer or focus moves outside the dial, close without moving focus
```

## Leave Room for the Fan

The trigger is the only part that occupies layout space. On open, each action is positioned relative to its centre. A linear dial uses `radius` as its spacing; a radial dial uses it as the distance from the centre. `direction` controls where the line points, where the full circle starts, which way the semicircle faces or where the quarter circle ends. With the default `up`, the quarter circle runs from left to up, which suits a trigger near the lower-right corner.

Choose the radius for your actual labels and stage. Long labels, large text and tight spaces need more room. Don't clip the stage with `overflow: hidden` unless you've checked the open state. A few short labels work best; try a normal list if you need more space for choices.

## Migrate SVG Icons to Snippets

Both `icon` and `buttonIcon` accept text or Svelte snippets. Text is escaped and is **never parsed as markup**. Use an emoji or move custom SVG into markup that you write in your Svelte file. For example, replace this old action:

```ts
{ id: 'photo', label: 'Photo', icon: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3" /></svg>' }
```

with a snippet:

```svelte
<script lang="ts">
  import SpeedDial from '#lib/components/SpeedDial.svelte';
</script>

{#snippet photoIcon()}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
    <rect x="3" y="4" width="18" height="16" rx="3" />
  </svg>
{/snippet}

<SpeedDial actions={[{ id: 'photo', label: 'Photo', icon: photoIcon }]} />
```

The component marks icons as decorative. Keep snippets non-interactive and provide the action's name as the visible `label`.

## State Flow Diagram

```text
Closed ── press trigger ──► Open ── press trigger ───► Closed
                             ├── choose or Escape ──► Closed + focus trigger
                             └── outside or Tab out ► Closed + leave focus alone
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `actions` | `SpeedDialAction[]` | `[]` | Each has a unique `id` and visible `label`, plus optional `icon` (text or snippet), `onclick`, `disabled` and `class`. |
| `type` | `'linear'`, `'circle'`, `'semi-circle'` or `'quarter-circle'` | `'linear'` | Fan shape. |
| `direction` | `'up'`, `'down'`, `'left'` or `'right'` | `'up'` | Line direction, circle start, semicircle midpoint or quarter-circle endpoint. |
| `radius` | `number` | `80` | Linear spacing or radial distance in CSS pixels. |
| `transitionDelay` | `number` | `24` | Opening stagger in milliseconds. |
| `disabled` | `boolean` | `false` | Disables the trigger and hides any open actions. |
| `buttonIcon` | `string` or `Snippet` | `'+'` | Decorative icon next to the trigger label. |
| `buttonLabel` | `string` | `'Actions'` | Visible trigger label. |
| `isOpen` | `boolean` | `false` | Optional bindable disclosure state. |
| `class` | `string` | — | Additional classes on the outer element. |

## Edge Cases

- No actions means a disabled trigger. Disabled actions still show their labels but cannot be chosen or Tab-focused.
- Escape works when the dial has focus. Tab and Shift+Tab follow the page rather than stopping at the dial. An action can move focus somewhere else after the dial closes, for example to a newly opened form.
- Reduced motion shows the open fan immediately, without movement or stagger. Closing always hides it immediately.
- Colours follow the OS or an explicit `data-theme="light"` / `data-theme="dark"` on a parent. Override the `--sd-*` CSS variables to match your app.
- **Migration:** remove `showTooltip` and `tooltipPosition`; labels are always visible in the open dial. The `mask` prop is gone: this is a non-modal control, not a dialog. Set `radius={60}` if you want the old linear spacing and your labels fit it.

## Dependencies

Svelte 5.29+ for attachments (`{@attach}`). No other components, packages or stylesheets are needed.

## File Structure

- `SpeedDial.svelte` — all component logic, types and styling; copy this file.
- `SpeedDial.test.ts` — behaviour, focus and icon rendering tests.
- `src/routes/speeddial/+page.svelte` — live attachment composer and layout playground.
