# HoldToConfirm — Technical Logic Explainer

## What Does It Do? (Plain English)

HoldToConfirm is a button for things that can't be undone, such as deleting photos or sending a message to everyone. You hold it down, and colour fills it from left to right. When it's full, it goes off. Let go early, and nothing happens.

It saves you from an "Are you sure?" box, and it's hard to do by accident.

## How It Works (Pseudo-Code)

```
when the button is pressed:
  start a timer, and start filling the button

if the timer finishes:
  confirm

if the button is let go first:
  if it was only a quick press: ask for a second press
  otherwise: they changed their mind, so go back to the start
```

## The Core Concept: The Timer Decides, CSS Draws

The fill is a second copy of the button in full colour, lying on top of the first. `clip-path` hides it, and a CSS transition uncovers it from the left.

It would be tempting to confirm when that transition ends. Don't. Some sites shorten every animation for people who prefer less motion, and the button would then go off as soon as it was touched. So a timer decides when the hold is complete, and CSS only draws it.

## People Who Can't Hold a Button

Holding is hard with shaky hands, and impossible with most screen readers and voice control, which send a single click. So there's a second way: press once, and the button says "Press again to confirm" for five seconds.

- Two presses less than half a second apart don't count, because that's usually an accidental double-click.
- Letting go after a longer hold means someone changed their mind, so it doesn't count as a first press.
- Screen readers read out "Press again to confirm" and "Done".

## State Flow Diagram

```
            press                  full time
  ready ───────────► holding ───────────────────► done
    ▲                  │  │                         ▲
    │  let go early,   │  │ quick press             │ press again
    │  slide off, or   │  ▼                         │
    ├──────────────────┘ again ─────────────────────┘
    │                     │
    └─────────────────────┘
        five seconds pass
```

After two seconds, "done" goes back to "ready".

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `onConfirm` | `() => void` | — | Runs once the button has been held for long enough, or pressed twice. |
| `label` | `string` | `'Hold to confirm'` | The words on the button. |
| `againLabel` | `string` | `'Press again to confirm'` | Shown after a quick press. |
| `doneLabel` | `string` | `'Done'` | Shown for two seconds afterwards. |
| `duration` | `number` | `1500` | How long to hold, in milliseconds. |
| `color` | `string` | `'#c81e1e'` | The colour that fills the button. Its text turns white, so pick a dark one. |
| `disabled` | `boolean` | `false` | Stops the button from being used. Cancels a hold that has started. |

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| The pointer or finger slides off the button | The hold is cancelled. |
| Someone switches window during a hold | The hold is cancelled. |
| Another mouse button is pressed during a hold | The hold is cancelled. |
| The button is scrolled during a hold | The hold is cancelled. Scrolling in other boxes doesn't affect it. |
| The button is disabled or removed during a hold | The hold is cancelled. |
| Someone right-clicks | Nothing happens. |
| Someone prefers less motion | They hold it for just as long. The fill still shows how far they've got, but the button doesn't shrink. |
| `onConfirm` deletes the button's own row | Keyboard focus goes with it. Move focus somewhere sensible in `onConfirm`. |
| The action needs permission | Check it on your server too. A button in a browser can't protect anything. |

## Dependencies

None beyond Svelte 5. The component works with or without Tailwind.

## File Structure

```
src/lib/components/HoldToConfirm.svelte     # the component
src/lib/components/HoldToConfirm.md         # this guide
src/lib/components/HoldToConfirm.test.ts    # tests for when it goes off, and when it mustn't
tests/hold-to-confirm.spec.ts               # tests in real browsers
src/routes/holdtoconfirm/+page.svelte       # the demo page
```
