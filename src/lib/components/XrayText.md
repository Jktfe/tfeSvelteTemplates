# XrayText

## What Does It Do? (Plain English)

XrayText shows some words with a secret underneath. A round X-ray drifts across them and shows a little of the secret at a time.

Point at the words to move the X-ray yourself. Press them to see everything, and press again to hide it.

## How It Works (Pseudo-Code)

```
put the secret right on top of the words
cut it to a small circle

nobody pointing → the circle drifts from side to side
pointing        → the circle follows
pressed         → the circle grows until it shows everything
```

## The Core Concept: A Secret Cut to a Circle

The secret sits in the middle of the words, on top of them. It has a dark background, but `clip-path` cuts away everything outside a circle:

```css
clip-path: circle(var(--lens, 1.1em) at var(--spot, 50% 50%));
```

`--spot` is the middle of the circle. The script sets it to where you're pointing, and that's all the script has to do with the picture.

The glow is a `drop-shadow` on the element around the secret. Unlike `box-shadow`, it follows the circle instead of the box.

## CSS Animation Strategy

The drift is a CSS animation that moves the circle from the first letter of the secret to the last, and back. Longer secrets start further along, so a few of these together don't move in step. It stops while you're pointing or when the secret is open. Opening is a CSS transition to a circle that's bigger than the screen.

## State Flow Diagram

```
             point               press
 drifting ─────────► following ─────────► open
    ▲                    │                  │
    └────────────────────┘                  │
    ▲          leave                        │
    └───────────────────────────────────────┘
                     press again
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `text` | `string` | — | What everyone can see. |
| `revealText` | `string` | — | What the X-ray finds. |

It takes its font, size and colour from whatever it's inside. To make the X-ray bigger or smaller, set `--lens` there too. It's normally `1.1em`.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `text`, `revealText` | The same, but `revealText` is needed. |
| `pattern`, `density` | Gone. There are no dots or lines over the words. |
| `revealOn`, `manualOpen` | Gone. Pointing and pressing always work. |
| `revealColor`, `ariaLabel`, `class`, `children` | Gone. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Someone uses a keyboard | They can Tab to it, and press Enter or Space to open it. |
| Someone uses a screen reader | It reads both the words and the secret, so don't use it for anything truly secret. |
| Someone prefers less motion | The X-ray waits in the middle, and opens without growing. |
| Someone uses a touchscreen | A sideways swipe moves the X-ray, and a tap opens it. Swiping up or down scrolls the page. |
| JavaScript is turned off | The X-ray still drifts. |
| One phrase is much longer | The space fits the longer one. Phrases of about the same length look best. |
| The words don't fit on one line | They wrap. The X-ray only drifts across the middle, but pressing shows everything. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/XrayText.svelte    the component
src/lib/components/XrayText.md        this guide
src/lib/components/XrayText.test.ts   unit tests
src/routes/xraytext/+page.svelte      the demo
tests/xraytext.spec.ts                browser tests
```
