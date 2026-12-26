# ScratchToReveal — Technical Logic Explainer

## What Does It Do? (Plain English)

ScratchToReveal is a scratch card. It puts a shiny coating over something, and you rub it off with a finger or a mouse. Once half of it is gone, the rest fades away.

It suits a joke's answer, a fortune, or a small surprise.

**This isn't security.** The coating only covers things on the screen. What's underneath is already in the page, and anyone can find it. If a prize or a code is worth something, choose it on your server, and send it only when it's been won.

## How It Works (Pseudo-Code)

```
when a finger or mouse goes down on the coating:
  start a scratch

as it moves:
  draw a thick line from the last place to this one
  tick off every dot the line passes over

when it's let go:
  if half the dots are ticked off: fade out the rest
```

## The Core Concept: Black Cuts, White Shows

The coating is an SVG drawn over the content, with a mask. In a mask, white parts show and black parts are cut away. So the mask starts as a white rectangle, and each scratch is a thick black line on top:

```svelte
<mask id="…">
	<rect width="100%" height="100%" fill="white" />
	<path d={scratches} stroke-width={brush} />
</mask>
```

A browser doesn't report every place a fast finger touches. Because the places are joined by lines, a quick swipe still leaves a solid scratch.

## Keeping Score With Dots

How much has been scratched off? Counting pixels is slow and fiddly. Instead, the script imagines 144 dots spread evenly over the card. Each time the scratch moves, it ticks off any dot close enough to the new line. When half are gone, that's half the card.

## People Who Can't Scratch

Scratching needs a steady hand, and it's impossible with a screen reader, a switch or voice control. So there's always a button, and everyone can see it.

- Until the card is revealed, the content is `inert`. Tab and screen readers can't reach the surprise early.
- After the button is pressed, keyboard focus moves to what was underneath.
- On a phone, moving a finger sideways scratches. Moving it up or down still scrolls the page, so nobody gets stuck on a big card. The arrow on the coating shows which way to go. If someone scrolls by mistake, their mark is undone and the words come back.

## Giving Someone a New Card

Put the card inside `{#key}`. When the key changes, Svelte makes a new card with a fresh coating:

```svelte
<script lang="ts">
	import ScratchToReveal from '#lib/components/ScratchToReveal.svelte';
	let card = $state(1);
</script>

{#key card}
	<ScratchToReveal>This is card {card}</ScratchToReveal>
{/key}
<button type="button" onclick={() => card++}>New card</button>
```

Setting `open` to `false` covers a revealed card again. But it does nothing to a card that's only partly scratched, because `open` was already `false`. Always use `{#key}` when what's underneath changes, or an old scratch will show part of the new surprise.

## State Flow Diagram

```
             press and move
  covered ──────────────────► scratching
   ▲  ▲  │                       │   │
   │  │  │ button                │   │ let go, with half gone
   │  │  └──────────► open ◄─────────┘
   │  │                 │        │
   │  │ set open to     │        │ let go, with less than half gone
   │  │ false           │        │ (the scratches stay)
   │  └─────────────────┘        │
   └─────────────────────────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `Snippet` | — | What's under the coating. |
| `open` | `boolean` | `false` | Whether the coating has gone. Use `bind:open` to follow it. For a new card, use `{#key}`. |
| `label` | `string` | `'Scratch here'` | The words on the coating. They fade as soon as someone starts to scratch. |
| `buttonLabel` | `string` | `'Show me'` | The button for people who can't scratch, or would rather not. |
| `color` | `string` | `'#b8c0cc'` | Colour of the coating. The words on it are dark, so pick a light one. |
| `brush` | `number` | `44` | How wide each scratch is, in pixels. |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `onReveal={…}` | `bind:open` |
| `scratchText`, `scratchColor`, `brushSize`, `skipText` | `label`, `color`, `brush`, `buttonLabel` |
| `allowReset`, `resetButtonText` | Use `{#key}` and a button of your own. See "Giving Someone a New Card". |
| `width`, `height` | Gone. The card is the size of its content, so style that. |
| `class` | Gone. Put the card inside an element of your own, and style that. |
| `revealThreshold`, `autoReveal` | Gone. Half is enough, which is the `ENOUGH` number in the component. |
| `scratchImage`, `scratchTextColor`, `scratchTextSize`, `brushShape`, `showProgress`, `progressColor`, `onProgress`, `disabled` | Gone, to keep it simple. |

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| JavaScript is turned off | There's no coating. People simply see what's inside. |
| JavaScript is on, but fails to load | The coating lifts by itself after ten seconds. |
| The script arrives after that | The coating stays off, so it never comes back over something people are reading. |
| Animations are turned off and the script fails to load | The coating stays. |
| Your site's CSS overrides `animation-delay` | The card may open by itself as the page loads. |
| Someone right-clicks, or uses a second finger | Nothing is scratched. |
| The card changes size part-way through | The scratches stay where they are, measured from the top left. |
| You cover the card again while keyboard focus is inside it | Focus is lost, because the content can't be used any more. Keep the button that covers it outside the card. |
| Someone prefers less motion | The rest of the coating goes at once, instead of fading. |
| The content is very small | The card stays at least 8rem tall, so there's room to scratch. |

## Dependencies

None beyond Svelte 5. The component works with or without Tailwind.

## File Structure

```
src/lib/components/ScratchToReveal.svelte     # the component
src/lib/components/ScratchToReveal.md         # this guide
src/lib/components/ScratchToReveal.test.ts    # tests for the dots, and for the button
tests/scratch-to-reveal.spec.ts               # tests in real browsers
src/routes/scratchtoreveal/+page.svelte       # the demo page
```
