# Tiptoe

## What Does It Do? (Plain English)

Tiptoe is a line of letters that stand on tiptoe to see your pointer. The nearer it is, the taller they stretch.

When they come into view, a wave runs through them, so people notice before they've pointed at anything. Press a letter, and it sends out another.

It used to be called VariableProximity.

## How It Works (Pseudo-Code)

```
split the text into words, and the words into letters

when the line comes into view, start a wave at the first letter
when somebody presses a letter, start one there

a wave:
  every letter looks up once
  the further it is from the start, the longer it waits

when the pointer moves, anywhere on the page:
  for each letter:
    near = 1 if the pointer is right on it, 0 if it's too far away
    CSS stretches the letter by that much
```

## The Core Concept: One Number for Each Letter

JavaScript only works out how near the pointer is, and gives that number to CSS as `--near`. It goes from 0 to 1.

CSS decides what "near" looks like. Here, it's a taller letter, and a new colour if you've asked for one. If you'd like it to do something else, such as tilt, that's the line to change.

## The Wave Is Only a Wait

Every letter does the same thing: it looks up, and comes back down. What makes it a wave is that each one waits a little longer than its neighbour:

```css
--away: max(var(--i) - var(--start), var(--start) - var(--i));
animation-delay: calc(var(--away) * 0.05s);
```

`--i` is the letter's own number, and `--start` is the one that was pressed. One of those two sums is always below zero, so `max` picks the real distance, whichever side the letter is on.

## CSS Animation Strategy

Letters stretch with `transform`. A transform changes how something looks, without changing the space it takes up, so the words around it never move and a line never breaks in a new place.

They stretch upwards from the line they stand on, so their feet stay put. CSS can't ask a font exactly where that line is, so this uses a place that's about right for most of them.

The old version changed the weight of the letters. That only works smoothly in some fonts, and everyone's computer has different ones.

## State Flow Diagram

```
 ┌─────────────┐ comes into view ┌──────────────┐
 │ out of view │ ──────────────► │ a wave, from │
 └─────────────┘                 │ one letter   │
                                 └──┬────────▲──┘
                       it runs out  │        │ somebody presses
                                    ▼        │ a letter
                                 ┌───────────┴──┐
                                 │ watches the  │
                                 │ pointer      │
                                 └──────────────┘

 They watch the pointer during a wave, too.
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `text` | `string` | — | The words. |
| `radius` | `number` | `160` | How near the pointer has to be before a letter notices, in pixels. |
| `stretch` | `number` | `1.8` | How tall the nearest letter gets. 2 is twice as tall. |
| `color` | `string` | no change | The colour the nearest letter turns. |

The size, font and weight come from the text around it.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `axes` | `stretch`. It doesn't need a special font any more. |
| `falloffCurve`, `transitionMs`, `class` | Gone. |
| `radius={120}` was the default | It's 160 now. |
| It brought its own font | It uses yours. |
| `distance()`, `falloff()` and the other functions | Gone. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Something is just above it | Letters grow over it. Leave some room. |
| Someone uses a touchscreen | Letters look at a finger while it's down, and stop when the page starts to scroll. |
| Someone uses a keyboard | They get the wave when it comes into view. Pressing is only for fun, so Tab doesn't stop here. |
| Someone prefers less motion | Letters stand still, and only change colour. There are no waves. |
| Someone uses a screen reader | It reads the words normally, once. |
| JavaScript is turned off | It's ordinary text. |
| A word is wider than the screen | It carries on underneath. |
| The text has emoji made of several parts, or joined-up writing such as Arabic | They come apart, because each letter is on its own. Don't use it for those. |
| The words are in Hebrew | They come in the right order, on any page. The exception is a run of several English words inside a Hebrew line: those come out in reverse. |
| It's inside an underlined link | The underline stretches with the letters. |
| Your heading has gradient letters (`background-clip: text`) | Use a plain colour. The words can disappear in Safari. |
| It's a long paragraph | Every letter measures itself whenever the pointer moves. Keep it to a few sentences. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/Tiptoe.svelte    the component
src/lib/components/Tiptoe.md        this guide
src/lib/components/Tiptoe.test.ts   unit tests
src/routes/tiptoe/+page.svelte      the demo
tests/tiptoe.spec.ts                browser tests
```
