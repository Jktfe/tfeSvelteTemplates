# NeonSign

## What Does It Do? (Plain English)

**A NeonSign is a few words in glowing glass, on a dark wall of their own.**

It stutters as it comes on, then stays still. You can switch it off, and you can put out a letter or two.

**Think of it like:** the sign over a chip shop. Everybody can read it from across the road, and the H has been out since March.

**Something similar:** GlitchText is for words that jump like a worn-out tape. CRTScreen is a whole old television, with things on it.

## How It Works (Pseudo-Code)

```
cut the words wherever there's a [letter] in brackets
draw them all as grey glass, on a dark wall

if the sign is on:
  make the words white, with four coloured shadows behind them
  leave the letters from the brackets grey
  go dark and light twice, then stay lit
```

## Making It Glow

Real neon looks nearly white in the middle, and the colour is in the air around it. So the letters are white, and the glow is four `text-shadow`s in your colour, each softer and wider than the last.

They're measured in `em`, which means they grow with the words. Make the sign bigger with `font-size`, and the glow keeps up.

## Colour, Wall and Lettering

Set these on the sign's parent, or on anything around it:

```svelte
<div class="cafe">
  <NeonSign text="Open" />
</div>

<style>
  .cafe {
    --neon-colour: #21d4fd; /* The light. Any colour you like. */
    --neon-wall: none;      /* No wall, if what's behind it is dark already. */
    font: 3rem 'Snell Roundhand', 'Segoe Script', cursive;
  }
</style>
```

Bright colours look best. White letters need something dark behind them, so only take the wall away if yours is dark.

## The Stutter

It's two flashes in just over a second. Flashing more than three times a second can be dangerous for some people, so please don't add more.

It always starts dark. Somebody pressing a switch over and over keeps sending it back to the dark, so they can't make it flash quickly either.

It starts as soon as the page opens. A sign a long way down is already lit by the time people get there, so the best place for one is near the top, or behind a switch.

## Coming From the Old Version

| Before | Now |
|---|---|
| `value` | `text` |
| `broken={[7]}` | Brackets: `text="Fresh p[l]ants"` |
| `colour="cyan"` | `--neon-colour: cyan`, or any other colour |
| `size="lg"` | `font-size` |
| `flicker`, `paused`, `seed`, `pulseDuration`, `pulseRange` | Gone. It stutters once and then stays still, so there's nothing to pause |
| `intensity`, `class` | Gone. The file is short, so change the shadows there |

## State Flow Diagram

```
        on={true}                       after 1.2 seconds
 off ───────────────► stuttering ─────────────────────────► lit
  ▲                       │                                  │
  └───────────────────────┴───────── on={false} ─────────────┘
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `text` | `string` | — | The words. Put a letter in `[brackets]` if it no longer lights up. |
| `on` | `boolean` | `true` | Switches the sign on and off. |

## Edge Cases

| Situation | What happens |
|---|---|
| Real brackets, such as `[sic]` | They can't be shown as a pair. Use round ones. |
| A bracket with no partner | It's shown as it is. |
| Switched off | The words are grey glass, which you can still read. |
| Emoji | They keep their own colours, and get a glow. |
| Joined-up writing, such as Arabic | It stays joined, even with a letter out. Safari may leave a thin dark stripe in the glow beside that letter. |
| A long sign | It wraps between words. A word too long for its line breaks. |
| Screen readers | They're told the whole word, and nothing about the dead letter. They aren't told if the sign is on, so say that nearby if it matters. |
| Less motion | It comes on without the stutter. |
| High-contrast mode | The glow goes and the wall becomes a border. Unlit letters are in the computer's own colour for things that are off. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/NeonSign.svelte       the component
src/lib/components/NeonSign.md           this guide
src/lib/components/NeonSign.test.ts      quick tests
src/routes/neonsign/+page.svelte         the demo
tests/neon-sign.spec.ts                  tests in real browsers
```
