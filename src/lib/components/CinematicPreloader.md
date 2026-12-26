# CinematicPreloader

## What Does It Do? (Plain English)

It opens your page like an old film: 3, 2, 1, with a hand sweeping round behind each number, and then the curtain lifts. A click or any key skips it.

It's an opening, not a loading bar. It doesn't wait for anything, so a slow picture may still be loading when the curtain goes up.

## How It Works (Pseudo-Code)

```
show the page
lay a curtain over the top of it

CSS, with no script needed:
    show 3, then 2, then 1, each for a third of the time
    sweep the hand round once for each number
    slide the curtain up off the screen

when it has lifted, or someone clicks or presses a key:
    remove the curtain
```

## The Core Concept: a curtain that can't get stuck

The danger with any opening like this is the script that lifts the curtain not running. Then nobody can see your page at all.

Here the curtain lifts with a CSS animation, which has its waiting time built in:

```css
translate: 0 -100%;
animation: lift 0.9s var(--duration) cubic-bezier(0.76, 0, 0.24, 1) both;
```

The first line puts the curtain off the top of the screen, and that's its normal place. Only the animation holds it down: it starts covering the page, waits for the countdown, and takes 0.9 seconds to lift. `both` makes it cover the page during the wait as well.

So if animations are switched off, there's no curtain, and if JavaScript is off, it still goes up. JavaScript only handles skipping, and tidies up afterwards.

## CSS Animation Strategy

The sweeping hand is a `conic-gradient`, which paints like slices of a pie. Its angle is held in `--sweep`.

Browsers can't normally animate a custom property, because they don't know what kind of value it holds. `@property` tells them it's an angle, so they can move it smoothly from 0 to 360 degrees.

The ring and the numbers are sized in `cqmin`, a percentage of the curtain's shorter side. That keeps them round and on screen, whether the window is tall or wide.

## State Flow Diagram

```mermaid
stateDiagram-v2
    [*] --> Three
    Three --> Two
    Two --> One
    One --> Lifting
    Lifting --> Gone
    Three --> Gone : click or key
    Two --> Gone : click or key
    One --> Gone : click or key
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `children` | `Snippet` | — | Your page: whatever you put between the tags. |
| `duration` | `number` | `2400` | How long the countdown lasts, in milliseconds. The curtain then takes 900 more to lift. |
| `color` | `string` | `'#18181b'` | Colour of the curtain. The numbers are white, so pick a dark one. |

## Edge Cases

| Situation | What happens |
|---|---|
| Someone prefers less motion | There's no curtain. They see your page straight away. |
| Someone uses a screen reader | The countdown is hidden from it, and your page can be read from the start. |
| JavaScript is off, or fails to load | The curtain still lifts. It can't be skipped. |
| Someone presses Tab during the countdown | That counts as a key, so the curtain goes and they can see where they are. |
| Someone presses Enter or Space during the countdown | It skips the countdown, and doesn't press any button hidden underneath. |
| Animations are switched off | There's no curtain. |
| Someone comes back to the page | It plays again on every visit, so keep it short and use it on one page. |
| It's inside a small box | The curtain still covers the whole window. |
| The page is printed | The curtain is left out. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/CinematicPreloader.svelte    # the component
src/lib/components/CinematicPreloader.md        # this guide
src/lib/components/CinematicPreloader.test.ts   # quick tests
tests/preloader.spec.ts                         # tests in real browsers
src/routes/cinematicpreloader/+page.svelte      # the demo page
```
