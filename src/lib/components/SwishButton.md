# SwishButton — Technical Logic Explainer

## What Does It Do? (Plain English)

SwishButton has a small dot beside its words. Point at it, and the dot grows until it fills the whole button with colour, while an arrow slides in.

It suits the one button on a page that you most want people to press.

## How It Works (Pseudo-Code)

```
draw the button, with a gap on the left for the dot
on top, put a full layer of colour, with its own copy of the words and an arrow
cut that layer down to a small circle: the dot

when it's pointed at, pressed, or reached with Tab:
  let the circle grow until it reaches every corner
```

## The Core Concept: The Dot Is a Window

The dot isn't a dot. It's a tiny window on to a second button, which is already there in full colour.

```css
.fill {
	clip-path: circle(0.3em at 1.4em 50%);
}
.swish:hover .fill {
	clip-path: circle(150% at 1.4em 50%);
}
```

`clip-path` hides everything outside the circle. As the circle grows, more of the second button shows. That's why each letter changes colour at the very moment the edge passes over it.

## Pointing, Tabbing and Tapping

A mouse can point without pressing, but a finger can't. On a touch screen, a browser often leaves `:hover` stuck on after a tap. So `:hover` only counts where there's a real pointer, and on a touch screen the button fills while you press it.

Reaching it with the Tab key fills it as well.

## State Flow Diagram

```
              point at it, press it, or Tab to it
  small dot ─────────────────────────────────────► full of colour
      ▲                                                  │
      └──────────────────────────────────────────────────┘
                     move away, or let go

  disabled: always the small dot
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `text` | `string` | — | The words on the button. |
| `href` | `string` | — | Where it goes. This makes it a link. |

Anything else you add goes on to the button itself, such as `onclick`, `type="submit"`, `disabled`, `class` or `style`.

Two CSS colours change how it looks. The button grows with its `font-size`.

| Colour | What it's for |
|--------|---------------|
| `--swish-accent` | The dot, and the colour that fills the button. |
| `--swish-on-accent` | The words and arrow on top of that colour. |

```svelte
<SwishButton text="Feed the cat" style="--swish-accent: #c2410c; --swish-on-accent: white" />
```

## Moving From the Old Version

| Before | Now |
|--------|-----|
| Always 8rem wide | As wide as its words. Set a `width` in `style` if you need one. |
| `text` could be left out | It's required. |
| `disabled` showed a cross when you pointed at it | It looks faded, and nothing moves. |
| `type="reset"` showed a different arrow | Every button has the same arrow. |
| `--swish-surface`, `--swish-fg`, `--swish-border` | Gone. Set `background`, `color` or `border-color` in `style`. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| The words are long | They wrap inside the button. |
| It's inside a form | It doesn't send the form, unless you add `type="submit"`. |
| It's a link that opens a new tab | Add `target="_blank"`, as on any link. |
| Someone prefers less motion | The colour appears at once. |
| Someone uses a screen reader | They hear the words once. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/SwishButton.svelte   # the component
src/lib/components/SwishButton.md       # this guide
src/lib/components/SwishButton.test.ts  # unit tests
tests/swishbutton.spec.ts               # tests in real browsers
src/routes/swishbutton/+page.svelte     # the demo page
```
