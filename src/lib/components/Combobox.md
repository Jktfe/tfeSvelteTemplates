# Combobox

## What Does It Do? (Plain English)

It's a box you type in, with a list under it that gets shorter as you type. People can choose one thing, or several.

**Which one do you need?**

- **The browser's own `<select>`:** for a short list. It needs no code, works everywhere, and is very good on phones.
- **The browser's own `<datalist>`:** when any answer will do, and you only want to help with the typing. It only suggests. If somebody types "Narnia" in a list of countries, the form will send it.
- **Combobox:** for a long list, when the answer has to be one that's on it.
- **TagInput:** when people make up words of their own.

## How It Works (Pseudo-Code)

```
when someone types:
  show the choices with those letters anywhere in them
  mark the first one

when someone presses Up or Down:
  mark the row above or below, and go round at the ends

when someone presses Enter, or clicks a row:
  keep that choice
  if they can only have one:
    close the list, and show the choice in the box
```

## The Core Concept: The Keyboard Stays In The Box

If the keyboard moved into the list, you'd have to go back to the box to type another letter. So it never leaves. The list only marks one row, and `aria-activedescendant` tells screen readers which one.

Pressing the mouse on the list would normally take the keyboard out of the box. The list stops that, with `preventDefault()` on `mousedown`.

## Accessibility

- The label is a real `<label>`, and everybody can see it. Clicking it goes to the box.
- Only one row is ever coloured, and it's the one Enter chooses. The mouse and the keyboard move the same mark.

| Key | What it does |
|-----|--------------|
| Up, Down | Opens the list, or moves through it |
| Enter | Chooses the coloured row |
| Escape | Closes the list, and changes nothing |
| Backspace, in an empty box | Takes away the last choice. With only one, that leaves none |
| Home, End | Move through what you've typed, as in any other box |

- While someone writes in Japanese or Chinese, these keys are left alone.

## In a Form

Give it a `name`, and it's sent with the form like any other box. With several choices, each is sent under the same name, so read them with `getAll`:

```ts
const data = await request.formData();
const sauce = data.get('sauce');
const toppings = data.getAll('topping');
```

A reset button puts back the choice it started with.

It has no `required`, as browsers don't check the hidden boxes it sends its choices in. Check for a choice yourself, on the server too.

## State Flow Diagram

```
┌────────┐  click, Tab, or type   ┌────────┐ ──┐
│ closed │ ─────────────────────► │  open  │   │ type, Up, Down
└────────┘                        └────────┘ ◄─┘
     ▲                                │
     ├── choose (keeps it) ───────────┤   with several choices,
     └── Escape, or leave the box ────┘   the list stays open
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | `string` | Needed | The words above the box. |
| `options` | `ComboboxOption[]` | Needed | The choices. Each has a `value` for your code, and a `label` for people. |
| `value` | `string`, `string[]` or `null` | nothing chosen | The choice, or a list of them with `multiple`. Use `bind:value`. |
| `multiple` | `boolean` | `false` | Lets people choose more than one. |
| `name` | `string` | — | What to call the choice in a form. With several, each is sent under this name. |
| `placeholder` | `string` | `'Search…'` | The hint in an empty box. |
| `emptyMessage` | `string` | `'No matches'` | What the list says when nothing matches. |
| `disabled` | `boolean` | `false` | Stops people from changing it. |

To change the colour, set `--combobox-color` on whatever the box is inside.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `label` was hidden, so you wrote your own above the box | It shows its own. Take yours away. |
| Home and End went to the first and last row | They move through what you've typed. Up from the first row goes to the last. |
| You couldn't go back to no choice, unless you used `multiple` | Backspace in an empty box does that. `value` becomes `null`. |
| `id` and `class` | Gone. It shows its own label, so you don't need an `id`. To place it, put it inside something. |
| Leaving the box kept half-typed words, with `multiple` | They're cleared. |
| `--cb-border-focus` and the other colours | `--combobox-color` |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| `value` isn't one of the options | The box shows it as it is. |
| Nothing matches, or everything is already chosen | The list shows `emptyMessage`, and screen readers are pointed at it. |
| Someone holds Backspace down | It clears what they typed, and leaves their choices alone. |
| Someone presses Enter when nothing matches | Nothing. Their words stay, and the form isn't sent. |
| Someone holds Enter a moment too long | It chooses once, and doesn't send the form. |
| It's turned off, or in a `<fieldset>` that is | Nothing is sent. |
| Your own `onreset` cancels the reset | The choice stays as it is. |
| High-contrast mode | The row the keyboard is on has a line round it. |
| Two options have the same `value` | That's a mistake, and Svelte stops with an error. |
| There's no room below the box | The list opens above it. |
| The browser can't put the list on top of the page | It opens just below the box, and something around it may cut it off. |
| There are 1,000 options | That's fine, even on a slow phone. For many thousands, search on your server. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/Combobox.svelte    the component
src/lib/components/Combobox.md        this guide
src/lib/components/Combobox.test.ts   unit tests
src/routes/combobox/+page.svelte      the demo
tests/combobox.spec.ts                browser tests
```
