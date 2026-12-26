# ColorPicker

For a form, you probably want `forms/ColorField`: the browser's own picker with a hex box and presets.

## What Does It Do? (Plain English)

A colour picker that stays open. Drag in the square for how strong and how bright, slide the rainbow for the hue, type a hex code, or press a preset. Use it when people should watch something change as they drag.

## How It Works (Pseudo-Code)

```
keep hue, saturation and brightness
whenever one moves: value = their hex code
if value is changed from outside: read it back into the three
drag or arrow keys on the square: saturation and brightness
the range input: hue
hex box, on Enter or leaving it: use it if it is a colour, else put it back
```

## Why It Remembers the Hue

Black, white and grey have no hue in a hex code. If the picker only kept the code, dragging to the bottom of the square would turn the hue red. So it keeps the three numbers, and only reads `value` back when someone else has changed it.

## Scrolling on a Phone

A finger changes the colour the moment it lands, even when the person is only scrolling past. The browser then sends `pointercancel`, and the picker puts the colour back. The price: a drag on the square has to start sideways (or be a tap). A swipe straight up or down scrolls the page. So on a phone: tap, or start sideways, and then go any way you like.

If your picker sits in its own pop-up, where there is nothing to scroll, let the square take every touch: change `touch-action: pan-y` to `touch-action: none` on `.cp-square`.

## State Flow Diagram

```
controls ──▶ hue, saturation, brightness ──▶ value
                        ▲                      │
                        └── changed outside ───┘
```

## Props Reference

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` | `string` | `'#3b82f6'` | The colour as hex. Bindable. |
| `swatches` | `string[]` | twelve colours | Presets. `[]` hides them. |
| `label` | `string` | `'Colour picker'` | Names the group for everyone. |

Colours: `--cp-surface`, `--cp-text`, `--cp-ring`. It follows the system, or a parent with `data-theme="light"` or `"dark"`.

**Moving from the old version:** `showHex`, `showEyeDropper` and the eyedropper button have gone.

## Edge Cases

- **Something that is not a colour** in the hex box is put back.
- **Short codes** such as `#0af` work.
- **No transparency:** colours are six digits.

## Dependencies

Zero.

## File Structure

```
src/lib/components/ColorPicker.svelte   — component
src/lib/components/ColorPicker.md       — this guide
src/lib/components/ColorPicker.test.ts  — unit tests
src/routes/colorpicker/+page.svelte     — demo
tests/colorpicker.spec.ts               — browser tests
```
