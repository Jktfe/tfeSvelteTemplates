# Stepper

## What Does It Do? (Plain English)

It shows people how far through something they are: a row of numbers, with ticks on the steps they've finished. Use it for a checkout, a form with a few pages, or getting a cat to the vet.

**Think of it like:** the map above the doors on a train. It doesn't drive the train. It tells you which stop you're at, and how many are left.

## How It Works (Pseudo-Code)

```
you keep one number: current

for each step:
  before current?  draw a tick, and tell screen readers it's done
  the same?        draw a thick ring, and make its name bold
  after it?        draw a plain number

if you passed onSelect:
  make each step a button
  switch off the ones they haven't reached
```

## One Number Does It All

There's no list of what's done, and nothing to keep in step. `current` counts from 0, so `steps[current]` is the step they're on. Going back is just a smaller number, and `steps.length` means it's all finished.

Stepper only shows the steps. What's on each one is up to you.

## A Form in Steps

One form, one step at a time. The button sends the form, so Enter goes to the next step too, and the browser checks each answer on the way. The answers live in your own variables, so they're still there when somebody goes back.

```svelte
<script lang="ts">
  import { tick } from 'svelte';

  let step = $state(0);
  let name = $state('');
  let form: HTMLFormElement;

  async function go(to: number) {
    step = to;
    await tick(); // Wait for the new step to appear, then take the keyboard to it.
    form.querySelector('input')?.focus();
  }
</script>
```

Moving the keyboard matters. The box somebody was typing in has just gone, and without this they'd have to find their way back from the top of the page. The whole form is in the Usage section.

## In a Narrow Space

With less than 36rem to fit in, or 50rem for more than five steps, the names would be squashed. So the numbers stay, and "Step 2 of 5" and the current step's name go underneath. It goes by the space it's in, not the size of the screen, so it works in a sidebar too. Screen readers always get every name.

## Any Colour Is Safe

Set `--stepper-color` on something around it:

```svelte
<div style="--stepper-color: gold"><Stepper {steps} {current} /></div>
```

The colour is only used for rings, lines and a pale tint. The rings and lines have some of the text's own colour mixed in, so a pale yellow still shows up on white. Ticks, numbers and names are always the colour of the words around them, so you can read them whatever you choose.

## Coming From the Old Version

| Before | Now |
|---|---|
| `currentStep` | `current` |
| `clickable`, with `onSelect` | Just `onSelect` |
| `orientation="vertical"` | `vertical` |
| `activeColor`, `doneColor`, `pendingColor` | `--stepper-color` |
| `class` | Gone. Style something around it instead |

## State Flow Diagram

```
 to come ── current gets here ──► you are here ── current moves on ──► done
    ▲                                  ▲                                 │
    │                                  └──── they press it to go back ───┘
    │
    └── the steps after it are to come again
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `steps` | `string[]` | — | The name of each step, in order. |
| `current` | `number` | `0` | Where they are, counting from 0. |
| `onSelect` | `(index: number) => void` | — | Runs when somebody presses a step they've reached. Without it, steps can't be pressed. |
| `vertical` | `boolean` | `false` | Goes down the page instead of across it. |
| `label` | `string` | `'Progress'` | What the steps are for. Screen readers say this. |

## Edge Cases

| Situation | What happens |
|---|---|
| `current` is `steps.length` or more | Everything is ticked, and a narrow one says "All done". |
| `current` is below 0 | Nothing is ticked, and nothing is current. |
| Seven steps you can press, on a 320px phone | Each is about 36px wide and 44px tall, so they never overlap. That's narrower than the 44px we'd like for a thumb. With more than six, a Back button as well is kinder. |
| Somebody presses a step to come | Nothing. It's switched off, and Tab skips it. |
| Something sends them back while the keyboard is on a later step | The keyboard stays where it is. The step is still there, only switched off. |
| `steps` changes while somebody's part-way through | It keeps counting by position. If you take out a step they've passed, lower `current` by one too. The keyboard stays on the same number, which may now be a different step. If you take away the step it was on, move the keyboard yourself. |
| Two steps have the same name | Fine. |
| Eight steps or more | On a wide page, keep the names short, or long words may be cut into pieces. On a small phone, the numbers touch their rings from about eleven. `vertical` has room for both. |
| The page reads right to left | The steps start on the right. |
| High-contrast mode | Lines and rings are borders, so they stay. The current step has the thickest ring. |
| Less motion | Ticks appear at once, instead of being drawn. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/Stepper.svelte      the component
src/lib/components/Stepper.md          this guide
src/lib/components/Stepper.test.ts     quick tests
src/routes/stepper/+page.svelte        the demo
tests/stepper.spec.ts                  tests in real browsers
```
