# TickerTape

## What Does It Do? (Plain English)

TickerTape is a dark board of prices, scores or news that rolls past for ever, like the ones in stock exchanges and railway stations. When a value changes, it lights up.

It stops while someone points at it. There's a pause button too.

## How It Works (Pseudo-Code)

```
draw the list
draw it again, straight after the first

slide both along by exactly one list
jump back to the start, and do it again

when a value changes:
    draw it afresh, which plays its "light up" animation
```

## The Core Concept: Two Lists, End to End

Both lists slide left by the width of one list. At that moment, the second one is standing exactly where the first one began. Jumping back to the start looks like nothing happened, so it seems to go on for ever.

Each list is at least as wide as the board. That's why a short list doesn't leave a gap.

The second list is only for show. It's `inert`, so nobody can Tab to its links, and screen readers don't read everything twice.

## CSS Animation Strategy

The rolling is a CSS animation that moves each list by `-100%` of its own width. Pointing at the board, reaching a link on it with Tab, or pressing the button sets `animation-play-state: paused`.

Each value sits in a `{#key value}` block. When the value changes, Svelte takes the old one away and draws a new one, and a new element always plays its animation from the start.

## State Flow Diagram

```
          point at it, reach a link, or press pause
 rolling ──────────────────────────────────────────► stopped
    ▲                                                   │
    └───────────────────────────────────────────────────┘
          move away, or press pause again

 a value changes → it lights up for a second, rolling or not
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `items` | `TickerItem[]` | — | What's on the board. |
| `label` | `string` | `'Ticker'` | What the board is showing, for screen readers. |
| `seconds` | `number` | 4 for each item | How long one lap takes. |

Each item has:

| Name | Type | Description |
|------|------|-------------|
| `label` | `string` | What it is, such as "Biscuits". |
| `value` | `string` or `number` | How it's doing, such as "3 left". You can leave it out. |
| `change` | `number` | How far it's gone up or down, as a percentage. You can leave it out. |
| `href` | `string` | Makes it a link. You can leave it out. |

To change the colour of the values, set `--ticker-value` on whatever the board is inside. It's normally `#fbbf24`.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `delta` | `change`. It shows the number you give it, and doesn't add decimals. |
| `trend` | Gone. The arrow comes from `change`. |
| `speed` in pixels | `seconds` for one lap. |
| `aria-label` | `label` |
| `variant` | Gone. There's one dark board, and `--ticker-value` for its colour. |
| `direction`, `separator`, `class` | Gone. |
| `pauseOnHover` | Gone. It always stops, so people can read it. |
| `inferTrend()`, `formatDelta()` and the other functions | Gone. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Someone prefers less motion | The board stands still, and people can scroll it sideways. |
| JavaScript is turned off | It still rolls, and stops when someone points at it. The pause button does nothing. |
| The list is short | It spreads out to fill the board. |
| The list is empty | The board is blank. |
| Someone uses a touchscreen | It keeps rolling when they touch it. They can press pause. |
| Someone uses a screen reader | It reads the list once, with "up" and "down" instead of arrows. It doesn't interrupt when values change. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/TickerTape.svelte    the component
src/lib/components/TickerTape.md        this guide
src/lib/components/TickerTape.test.ts   unit tests
src/routes/tickertape/+page.svelte      the demo
tests/tickertape.spec.ts                browser tests
```
