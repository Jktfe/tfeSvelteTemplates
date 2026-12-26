# HeavyWords

## What Does It Do? (Plain English)

Point at the words, and the letters near your pointer turn bold and heavy. So heavy that the line sags under them. Move away, and it springs back.

Press a letter, and something lands on it: the line dips, and wobbles until it's still. When the words first come into view, a weight rolls along them once, so people notice before they've pointed at anything.

It used to be called LiquidTypeHero.

## How It Works (Pseudo-Code)

```
split the text into words, and each word into letters

when the pointer moves:
  for each letter: weight = 1 right under the pointer, falling smoothly to 0

CSS, for each letter:
  boldness = 400 + 300 × weight
  drop     = 0.35em × weight

when a letter is pressed:
  every letter dips and wobbles, the heaviest ones most
```

## One Number for Each Letter

JavaScript only works out one number for each letter, called `--weight`, and CSS does everything else with it. So if you'd like letters to turn gold as well, that's one more line of CSS.

The number follows a smooth curve, not a straight line. That's what makes it look like a washing line with something heavy on it, and not like a tent.

## Why the Neighbours Don't Move

A bold letter is wider than a light one. Normally the rest of the line would shuffle along to make room, and might even wrap.

So each letter also holds a bold copy of itself that has no height and can't be seen. The space is always wide enough for the bold one. There's a little room under each line too, so a sagging line never lands on the one below.

## State Flow Diagram

```
comes into view → a weight rolls along, once → still
                                                 │ pointer comes near
                                                 ▼
                    pressed → dips, wobbles →  sagging
                                                 │ pointer leaves, or a finger lifts or scrolls
                                                 ▼
                                               springs back → still
```

## Props Reference

| Prop | Type | Default | Description |
|---|---|---|---|
| `text` | `string` | needed | The words. |
| `reach` | `number` | `2.5` | How far the weight spreads. 1 is as far as the words are tall. |

The size, the colour and the font all come from whatever it's in.

## Edge Cases

- **Fonts:** turning bold smoothly needs a variable font that covers weights 400 to 700, such as IBM Plex Sans or Inter. In any other font, letters turn bold all at once, and still sag.
- **It always starts at an ordinary weight,** even in a bold heading, so there's something to get heavier than.
- **Less motion:** letters still get bolder, and nothing moves.
- **Screen readers** hear the words once, as words. The separate letters are hidden from them.
- **Keyboards:** it isn't a button, so Tab goes straight past. Don't make pressing it do anything that matters.
- **Phones:** it feels a finger, and a swipe still scrolls the page.
- **Long paragraphs:** use it for a heading or a line or two. Every letter is measured each time the pointer moves.
- **Joined-up writing,** such as Arabic, sags a word at a time, as cutting it into letters would make it impossible to read.
- **Gradient text disappears.** If you've coloured a heading with `background-clip: text`, the browser doesn't paint that behind letters that move. Give these words a plain colour.

## Dependencies

None, beyond Svelte 5.

## File Structure

```
src/lib/components/HeavyWords.svelte     the component
src/lib/components/HeavyWords.md         this guide
src/lib/components/HeavyWords.test.ts    unit tests
src/routes/heavywords/+page.svelte       the demo
tests/heavywords.spec.ts                 browser tests
```
