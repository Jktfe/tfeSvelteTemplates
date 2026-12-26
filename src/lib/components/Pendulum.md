# Pendulum — Technical Logic Explainer

## What Does It Do? (Plain English)

Pendulum hangs something from a rope, so it can swing. It swings when it first scrolls into view, and again when you brush past it with the pointer. Then it settles, hanging straight down.

It suits a shop sign, a bell, a price tag or a row of lanterns.

## How It Works (Pseudo-Code)

```
to push it:
  work out how many swings fit into five seconds
  make a wave that starts at rest, swings out, and fades to nothing
  play it, adding it to any swing that's already going

push it when it first scrolls into view
push it when a pointer brushes past, the way the pointer is going
```

## The Core Concept: One Push Is One Wave

The whole push is worked out before it starts, as a list of angles:

```ts
const fade = (1 - time) ** 2; // Each swing is smaller than the last.
return angle * fade * Math.sin(time * swings * 2 * Math.PI);
```

- **`Math.sin`** goes back and forth. It starts at zero, so the pendulum moves off gently.
- **`fade`** goes from 1 down to 0, so each swing is smaller. It reaches 0 exactly at the end, so there's nothing to cut short.

The browser then plays the list with `animate()`. There's no loop to look after.

## Pushing It Again

What if you push it while it's still swinging? Starting again would make it jump. A real pendulum adds the new push to the swing it already has, and the browser can do the same:

```ts
hanging.animate(frames, { duration: 5000, composite: 'add' });
```

Only three pushes can add up at once, so it never goes over the top.

## Longer Ropes Swing More Slowly

With a real pendulum, four times the length takes twice as long. The script follows that rule, using the height of the rope and whatever hangs from it. So you never set a speed, and a row of different lengths drifts out of step by itself.

## Swinging It Yourself

```svelte
<script lang="ts">
	import Pendulum from '#lib/components/Pendulum.svelte';
	let bell: Pendulum;
</script>

<Pendulum bind:this={bell}><img src="/bell.svg" alt="" width="80" /></Pendulum>
<button type="button" onclick={() => bell.swing()}>Ring the bell</button>
```

`swing(-1)` pushes it the other way. Use a real button, as here, so it works from a keyboard too.

If the swing means something, such as a new message, say so in words as well. Screen readers can't see it move.

## State Flow Diagram

```
              it scrolls into view, a pointer
              brushes past, or you call swing()
  hanging still ─────────────────────────► swinging ──┐
       ▲                                     │   ▲    │ another push
       │        five seconds, no more pushes │   └────┘ adds to it
       └─────────────────────────────────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `Snippet` | — | What hangs from the rope. |
| `angle` | `number` | `12` | How far one push swings it, in degrees. |
| `rope` | `number` | `40` | How long the rope is, in pixels. Longer ropes swing more slowly. |

The rope is the colour of the text around it.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `amplitude` | `angle` |
| `pivotOffset` | `rope`, which draws the rope as well. Use `rope={0}` for none. |
| `trigger="mount"` or `"viewport"` | It always swings when it first comes into view. |
| `trigger="click"` | Use a button of your own, and call `swing()`. |
| `trigger="manual"` | `swing()` still works, but it also swings by itself when it comes into view. |
| `frequency`, `decay`, `duration` | Gone. The length sets the speed, and it settles in five seconds. |
| `autoStartDelay`, `threshold`, `stop()` | Gone. |
| `class` | Gone. Put it inside an element of your own, and style that. |

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| Someone prefers less motion | It hangs still, even if you call `swing()`. |
| JavaScript is turned off | It hangs still. |
| Someone uses a touch screen | Touching it swings it. The page still scrolls. |
| It's near the edge of the page | It can swing past the side. Leave some room, or put `overflow: clip` on something around it. |
| `angle` is very big | Three quick pushes can take it to nearly three times `angle`. |
| It holds a link or a button | They work as usual, but they're harder to press while they move. |

## Dependencies

None beyond Svelte 5. The component works with or without Tailwind.

## File Structure

```
src/lib/components/Pendulum.svelte                  # the component
src/lib/components/Pendulum.md                      # this guide
src/lib/components/Pendulum.test.ts                 # tests for the path, and for less motion
src/lib/components/PendulumTestHarness.test.svelte  # a bell for those tests
tests/pendulum.spec.ts                              # tests in real browsers
src/routes/pendulum/+page.svelte                    # the demo page
```
