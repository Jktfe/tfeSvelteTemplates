# ContextMenu — Technical Logic Explainer

## What Does It Do? (Plain English)

ContextMenu puts actions beside a file, row or other object. Right-click to open at the pointer; tap the trigger to open beside it. Keyboard users can also use Enter, Space, Shift+F10 or the dedicated ContextMenu key. Items can have shortcut hints, separators, disabled states and danger styling.

## How It Works (Pseudo-Code)

```text
activate:
  put a tiny CSS anchor at the pointer or the invoker’s lower edge
  set open; after Svelte applies it, show the automatic popover if supported
  focus the first enabled item, or the menu if every item is disabled

move:
  arrows wrap; Home and End jump; skip separators and disabled items
  Enter and Space use the focused button’s standard activation

close:
  the browser dismisses the popover on Escape or an outside click
  Svelte syncs aria-expanded, preserving focus on any outside control
  selection restores focus before invoking the callback; Tab continues from the trigger
```

## Positioning and Browser Fallbacks

| Browser features | What opens |
| --- | --- |
| Popover and CSS anchors | A top-layer menu at the pointer or beside the keyboard trigger. CSS tries the other side of each axis and uses a bottom tray if no anchored placement fits. |
| Popover only | An actionable tray at the bottom of the viewport. It still escapes clipped ancestors and light-dismisses. |
| Neither | An inline menu below the trigger. It takes up space instead of relying on fixed positioning inside potentially clipped ancestors. A small listener handles Escape and outside pointer presses. |

The pointer or keyboard trigger positions a tiny, instance-specific anchor. CSS positions the menu beside that point without measuring the menu or walking its ancestors. Both popover modes constrain width and height; a long list scrolls inside the menu.

## Moving From the Old Version

The existing `items`, `onSelect`, `ariaLabel`, `disabled`, `class` and `children` props still work, including right-click and Shift+F10. Tap is now an additional way to open the menu; an ordinary mouse click is left alone, and normal activation of a nested link or control stays with that control. The documented implementation helpers `clampToViewport` and `isReducedMotion` were removed; CSS now handles both jobs. `normalizeItems` was removed: pass typed items with a unique ID for every action. `isInteractiveItem` and `nextEnabledIndex` remain available.

## State Flow Diagram

```text
closed → activation → open → focus first enabled item (or menu)
                          ├→ arrows/Home/End → another enabled item
                          ├→ selection → restore focus → callback
                          ├→ Tab/Shift+Tab → close → continue tabbing
                          └→ Escape/outside click → close → sync ARIA
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ContextMenuItem[]` | Required | `{ type: 'divider' }` or `{ id, label, shortcut?, disabled?, danger? }`. |
| `onSelect` | `(id: string) => void` | — | Receives the selected item ID. |
| `ariaLabel` | `string` | `'Context menu'` | Accessible menu name. |
| `disabled` | `boolean` | `false` | Stops the custom menu opening. |
| `class` | `string` | — | Extra trigger classes. |
| `children` | `Snippet` | Default prompt | Target content. |

## Edge Cases

- An empty or disabled menu leaves the native context menu alone.
- Supply typed entries and give every action a unique ID.
- One press does one thing. If someone holds Enter or Space a moment too long, the menu opens once, or chooses once.
- Inside a Drawer or another dialog, Escape shuts only the menu. WebKit, which Safari is built on, would shut both, even with a plain popover in a plain `<dialog>`, so we close the menu ourselves.
- If every item is disabled, the menu itself receives focus so Escape and Tab still work.
- Shortcut text is a visual hint, not an installed keyboard binding.
- Reduced motion removes the entrance animation, not the interaction.
- Both the system colour preference and a page’s explicit light or dark theme are respected.

## Dependencies

Svelte 5 only. The Popover API and CSS anchor positioning are progressive enhancements; there is no polyfill.

## File Structure

- `ContextMenu.svelte` — portable component, types and styles.
- `ContextMenu.test.ts` — helpers, render contract and fallback behaviour.
- `src/routes/contextmenu/+page.svelte` — classic and clipped demonstrations.
- `tests/contextmenu.spec.ts` — browser coverage for focus, dismissal and both fallbacks.
