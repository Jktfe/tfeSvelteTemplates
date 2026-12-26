# CountUp

## What Does It Do? (Plain English)

CountUp is a number that counts up when you scroll to it. It starts fast and slows down as it arrives. If the number changes later, it counts from the old one to the new one.

## How It Works (Pseudo-Code)

```
put the final number on the page

when the script starts:
    if the person prefers less motion, or can already see the number:
        leave it alone
    otherwise show the first number

when it scrolls into view:
    count to the final number

when the number changes:
    count from what's showing to the new one
```

## The Core Concept: The Real Number Is Always There

While it's counting, there are two numbers in the same space:

```svelte
<span class="see-through">42,857</span>
<span class="counting" aria-hidden="true">31,204</span>
```

The first is the real one. It's see-through, but it still takes up room, so nothing on the page moves while the other one grows. (Counting down is different: the space shrinks as digits go.) Screen readers and copying skip the changing number and get the real one.

## Writing the Number

The browser already knows how to write numbers, through `Intl.NumberFormat`. Pass its options as `format`:

| You want | Use |
|----------|-----|
| £1,200.00 | `format={{ style: 'currency', currency: 'GBP' }}` |
| £1,200 | `format={{ style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }}` |
| 99.8% | `value={0.998} format={{ style: 'percent', maximumFractionDigits: 1 }}` |
| 1.5m | `value={1500000} format={{ notation: 'compact' }}` |
| 12 km | `format={{ style: 'unit', unit: 'kilometer' }}` |

You can type a sign beside it instead, as in `<CountUp value={5} />★`. But the space is kept for the final number, so there may be a gap until the count gets there.

`locale` chooses whose commas and full stops to use. It's `'en-GB'` unless you change it, so your server and your visitor's browser always agree.

## Svelte Does the Counting

`Tween` comes with Svelte. You give it a number, and it moves there smoothly:

```ts
const count = new Tween(0, { easing: quartOut });
count.target = 100; // count.current now runs from 0 to 100
```

`quartOut` is what makes it slow down at the end. For a different feel, swap it for another from `svelte/easing`.

## State Flow Diagram

```
 waiting for the script
        │
        ├── less motion, or already being read ──► final number
        ▼
 first number, off screen
        │ scrolls into view
        ▼
 counting ──► final number
        ▲          │ value changes
        └──────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `number` | — | The number to end on. If it changes, it counts to the new one. |
| `from` | `number` | `0` | The number to start from. To count down, make it bigger than `value`. |
| `duration` | `number` | `1800` | How long the count takes, in milliseconds. |
| `format` | `Intl.NumberFormatOptions` | — | How to write the number, such as a currency or a percentage. |
| `locale` | `string` | `'en-GB'` | Whose commas and full stops to use. |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `end`, `start` | `value`, `from` |
| `prefix`, `suffix`, `decimals`, `useGrouping` | `format` |
| `trigger`, `threshold` | Gone. It counts when it scrolls into view. |
| `run()`, `reset()` | Gone. Change `value`, or put it inside `{#key}` to start again. |
| `easing` | Gone. It's `quartOut` in the component. |
| `size`, `class` | Gone. Set `font-size` on whatever it's inside. |
| `flash` | Gone. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| JavaScript is turned off | The final number is there. |
| The script never loads | The space stays empty for up to two seconds, then the final number appears. If the script arrives after that, it leaves a number that people can see alone. |
| Someone prefers less motion | They see the final number straight away. |
| `value` changes halfway through | It carries on from the number showing, to the new one. |
| `value` changes before it's been scrolled to | It counts to the newest one. |
| It counts down from a longer number | The space shrinks as digits go. Give it a `min-width` if that moves something. |
| Someone copies it while it counts | They get the final number. |
| Someone prints the page before scrolling to it | It prints the first number. |
| You need a real countdown clock | Don't use this. It slows down at the end, so it isn't a timer. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/CountUp.svelte    the component
src/lib/components/CountUp.md        this guide
src/lib/components/CountUp.test.ts   unit tests
src/routes/countup/+page.svelte      the demo
tests/countup.spec.ts                browser tests
```
