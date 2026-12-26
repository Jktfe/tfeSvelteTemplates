# GlitchText — Technical Logic Explainer

## What Does It Do? (Plain English)

GlitchText makes words jump like a worn-out video tape. The text is cut in two, the halves slip apart, and colour bleeds from the edges. Half a second later it's ordinary text again.

It happens each time the words scroll into view. It also happens when you point at them, or at the link or button they're in, and stops by itself after five seconds.

It suits a few words, such as a heading or a button label.

## How It Works (Pseudo-Code)

```
draw the words twice, one copy exactly on top of the other
show only the top of one copy, and only the bottom of the other

when the words are on screen:
  jump through a few steps, each with a new cut and a new slip
  then go back to ordinary text

while someone points at them, or tabs to the link or button they're in:
  repeat that every second, five times at most
```

## The Core Concept: Two Halves, One Pair of Numbers

Each step of the animation sets only two values: where to cut, and how far to slip.

```css
@keyframes glitch {
	0% {
		--cut: 62%;
		--slip: var(--strength);
	}
	8% {
		--cut: 35%;
		--slip: calc(var(--strength) * -1.5);
	}
	/* … */
}
```

Both halves read the same two values. One keeps what's above the cut and moves one way. The other keeps what's below it and moves the other way. They always meet at the cut, because there's only one cut.

`steps(1)` makes it jump from step to step. Without it, the words would glide, and it wouldn't look broken.

The colours are two text shadows, one on each side. They use the same slip, so bigger jumps bleed more colour.

## Resting Means Having No Value

Between glitches, `--cut` and `--slip` are set to `initial`, which means "no value". CSS skips any line that needs a missing value. So the clipping, the movement and the shadows all switch off together, and you're left with ordinary, sharp text.

Pointing uses this too. A second animation, `stop`, takes away the value of `--on` after five seconds, which switches the glitch off. It also waits a fifth of a second before it starts, so waving the pointer on and off the words can't make them flash faster.

## Using `loop` Safely

Words that never stop moving are hard to read, and hard to read next to. Keep `loop` for decoration, and give people a way to stop it:

```svelte
<script lang="ts">
	import GlitchText from '#lib/components/GlitchText.svelte';
	let loop = $state(true);
</script>

<h1><GlitchText text="Please stand by" {loop} /></h1>
<button type="button" onclick={() => (loop = !loop)}>{loop ? 'Stop' : 'Start'} the glitch</button>
```

Flashing more than three times a second can be dangerous for some people. Each glitch has only three jumps, with a rest in the middle, to stay below that. Please don't add more jumps or make it faster.

## State Flow Diagram

```
 off screen ──► scrolls into view ──► glitches once ──► rests
     ▲                                    ▲              │
     │                                    └── point at it, or Tab to it
     └────────── scrolls away ───────────────────────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `text` | `string` | — | The words. |
| `strength` | `string` | `'0.06em'` | How far the halves slip, as a CSS length. Use `em`, so it grows with the text. |
| `colors` | `[string, string]` | `['#00e5ff', '#ff00c8']` | The two colours that bleed from the edges. Any CSS colours. |
| `loop` | `boolean` | `false` | Glitch again every few seconds, instead of only once. |

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| Someone prefers less motion | The words stay still. |
| JavaScript hasn't loaded | The words are there, and stay still. |
| Someone uses a screen reader | They hear the words once. The second copy is marked as silent. |
| The browser is too old to mark it as silent | The words stay still. |
| Someone taps it on a phone | Nothing extra happens. It still glitches when it scrolls into view. |
| It's inside a link or button | Pointing at any part of that, or tabbing to it, sets it off. |
| The words are too long for one line | They wrap, and the cut goes across all the lines together. |
| It's in the middle of a sentence | It stays in one block, so a long phrase moves to a new line as a whole. |
| `strength` isn't a length, such as `0.1` | It doesn't glitch. Write `0.1em`. |
| Someone keeps pointing at it, or stays on its button | It stops after five seconds. Pointing at it again starts it again. |
| `loop` is on | Pointing at it changes nothing. It keeps going, so add a button to stop it. See "Using `loop` Safely". |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `intensity="subtle"`, `"moderate"` or `"wild"` | `strength="0.03em"`, `"0.06em"` or `"0.12em"` |
| `trigger="auto"`, which never stopped | `loop`, which rests between glitches |
| `trigger="viewport"` | Nothing to set. It always waits until it's on screen. |
| `trigger="hover"` | Nothing to set, but it now also glitches once when it scrolls into view. |
| `--glitch-cyan` and `--glitch-magenta` | `colors={['cyan', 'magenta']}` |

## Dependencies

None beyond Svelte 5. The component works with or without Tailwind.

## File Structure

```
src/lib/components/GlitchText.svelte     # the component
src/lib/components/GlitchText.md         # this guide
src/lib/components/GlitchText.test.ts    # tests for the words themselves
tests/glitch-text.spec.ts                # tests in real browsers
src/routes/glitchtext/+page.svelte       # the demo page
```
