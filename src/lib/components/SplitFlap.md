# SplitFlap

## What Does It Do? (Plain English)

SplitFlap is a station departures board. When the words change, each letter flips round until it reaches the right one.

It starts with the words already showing, and flips only when they change.

## How It Works (Pseudo-Code)

```
show every letter

when the words change:
    work out each letter's route from what it shows now
    every flipTime:
        each letter flips to the next one on its route
    stop when every route is finished
```

## The Core Concept: Four Half Letters

Each flap is a small drawing (an SVG) made of four half letters. On the way from A to B:

| Half | Shows | What it does |
|------|-------|--------------|
| Top, behind | B | Stays still |
| Bottom, behind | A | Stays still |
| Top, in front | A | Falls, and uncovers the top of B |
| Bottom, in front | B | Lands, and covers the bottom of A |

The letter is always drawn whole. The box around it shows only one half, so the two halves always line up.

CSS does the falling and landing by squashing each half flat with `scaleY`. The script only chooses the next letter.

## Getting There on Time

A real board flips through every letter on the way. From N to a space, that can be more than 20 flips, and a clock would never keep up. So there are two shortcuts:

- **Long trips skip ahead.** A letter flips at most 12 times. That's the `MOST_FLIPS` number in the component.
- **Digits only pass through digits.** Going from 9 to 0 takes one flip.

Each changing letter starts one flip after the one before it, so the change ripples along the board.

## Making It Easy to Read

- **Screen readers** get the words as ordinary text, once. The flaps are hidden from them.
- **Copying** takes the words, not the flaps.
- **It never interrupts.** Screen readers don't announce each change, because a clock would talk without stopping. If the change matters, such as a platform number, say it in your own words nearby:

```svelte
<SplitFlap value={platform} />
<p role="status">Your train leaves from platform {platform}</p>
```

- **With less motion,** the letters change at once.
- **Without JavaScript,** the first words are there.

## Fitting It In

The board follows the size of the text around it, so set `font-size`. If there isn't room, the flaps shrink to fit. Around 12 letters is plenty on a phone.

If it runs past its box instead, something around it isn't allowed to shrink:

- **Inside a flex row or a grid,** give the element around the board `min-width: 0`.
- **Inside a table,** give the table `table-layout: fixed` and `width: 100%`.

Two boards side by side share the space, so on a phone put one under the other. That matters most for people who use larger text.

Use `padEnd` to keep the board the same width when the words change:

```svelte
<SplitFlap value={city.padEnd(10)} />
```

Set the colours on it, or on anything around it:

```css
.board {
	--flap-color: #7c2d12;
	--flap-text: #ffedd5;
}
```

## State Flow Diagram

```
 still
   │ value changes
   ▼
 flipping ──► every letter has arrived ──► still
   ▲   │
   └───┘ value changes again: carry on from the letters showing now
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `string` | — | The words on the board. Letters are shown as capitals. |
| `flipTime` | `number` | `90` | How long each flip takes, in milliseconds. |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `flipDuration` | `flipTime` |
| `size` | Gone. Set `font-size`. |
| `charset` | Gone. It works out whether to use digits or everything. |
| `direction`, `stagger`, `intensity` | Gone. |
| `class` | Gone. Put it inside an element of your own, and style that. |

It no longer flips in when the page loads, because people saw the words, then a blank board, then the words again.

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| The words get longer | The new flaps start blank, then flip. |
| The words get shorter | The extra flaps go. Use `padEnd` to keep them. |
| A letter isn't on the reel, such as É or an emoji | It takes one flip. |
| The words change halfway through | It carries on from the letters showing now. |
| `value` is empty | Nothing shows. |
| The words are very long | Every flap still fits, but they get too small to read. Use two boards. |
| The words change faster than it can flip | It never catches up. A full change takes about 12 flips, plus one for each letter, so leave two seconds or so. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/SplitFlap.svelte    the component
src/lib/components/SplitFlap.md        this guide
src/lib/components/SplitFlap.test.ts   unit tests
src/routes/splitflap/+page.svelte      the demo
tests/splitflap.spec.ts                browser tests
```
