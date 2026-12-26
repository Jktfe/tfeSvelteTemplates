# Countdown

## What Does It Do? (Plain English)

Countdown is a flip clock that counts down to a moment. When the time comes, the clock goes away and whatever you put inside it appears.

Use it for a birthday, a launch, or toast.

## How It Works (Pseudo-Code)

```
ten times a second:
  look at the real time
  seconds left = the moment - now, and never less than 0

share the seconds left between the cards, biggest unit first

when a card's number changes:
  draw a new card, which plays the flip

when there are 0 seconds left:
  stop looking, show what's inside, and call ondone
```

## The Core Concept: Look at the Clock, Don't Count

It would be simpler to take 1 away every second. But browsers slow down timers in tabs you can't see, and stop them when the laptop is asleep, so the clock would soon be wrong.

This one works out the time left from the real clock every time. It looks ten times a second so it's never noticeably late, but the page only changes when a number does.

## CSS Animation Strategy

Each card has three flaps lying on top of it, and each flap is a copy of the whole card with half of it cut away:

1. The bottom of the old number stays where it is.
2. The top of the old number falls towards you.
3. The bottom of the new number lands on top of the old one.

The new number is on the card underneath all along, so when the flaps disappear, nothing moves.

There's no need to remember the old number. It's always one more than the new one, going back to 0 after the biggest number that fits.

## State Flow Diagram

```
               the time comes
 ┌──────────┐ ───────────────► ┌─────────────────────┐
 │ counting │   calls ondone   │ shows what's inside │
 └──────────┘ ◄─────────────── └─────────────────────┘
              "to" moves to later
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `to` | `Date`, `number` or `string` | — | The moment to count down to. |
| `units` | `CountdownUnit[]` | all four | Any of `'days'`, `'hours'`, `'minutes'` and `'seconds'`, biggest first. |
| `children` | `Snippet` | — | What to show when the time comes. Without it, the clock stays at zero. |
| `ondone` | `() => void` | — | Called when the time comes. |

You can also set these in your CSS, on whatever the clock is inside:

| Name | Normally | What it changes |
|------|----------|-----------------|
| `--countdown-size` | `3.5rem`, or less on a phone | The size of the numbers |
| `--countdown-card` | `#3f3f46` | The colour of the cards |
| `--countdown-digits` | `#fafafa` | The colour of the numbers |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `targetDate` | `to` |
| `onComplete` | `ondone` |
| `completedMessage="Done!"` | Put it inside: `<Countdown …>Done!</Countdown>` |
| `hideOnComplete` | Hide it yourself in `ondone`. |
| `format`, `showLabels`, `separator`, `padZeros` | Gone. There's one flip clock. |

Leaving out a unit works differently too. Two days away used to show as 0 hours if you left out the days. Now it's 48.

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| The moment has already passed | It shows what's inside straight away, and calls `ondone`. |
| The date is a typing mistake | Every card says NaN, which means "not a number". It never says the time has come. |
| The date has no time, as in `2030-01-01` | Browsers read that as midnight in London in winter, wherever the visitor is. Add `T00:00` for midnight where they are. |
| There are more than 99 days left | The card gets wider. |
| Someone changes the time on their computer | The clock follows it. Don't rely on it to enforce anything. |
| Someone prefers less motion | The numbers change without flipping. |
| Someone uses a screen reader | They can read the time left whenever they like. It only speaks up when the time comes. |
| JavaScript is turned off | It shows the time left when the page was made, and doesn't move. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/Countdown.svelte    the component
src/lib/components/Countdown.md        this guide
src/lib/components/Countdown.test.ts   unit tests
src/routes/countdown/+page.svelte      the demo
tests/countdown.spec.ts                browser tests
```
