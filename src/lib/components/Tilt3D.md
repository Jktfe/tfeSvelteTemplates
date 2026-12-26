# Tilt3D — Technical Logic Explainer

## What Does It Do? (Plain English)

Tilt3D makes a card tip as you point at it, as if you'd pressed it there. Light slides across it at the same time. When you move away, it settles back flat.

It suits a few playful cards, such as products, team members or badges.

**It's only decoration.** It does nothing on a touch screen, or for people who prefer less motion. So never make the tilt the only way to see something.

**Which one do I want?**

| Component | What it does |
|-----------|--------------|
| Tilt3D | Tips the card in 3D, with plain light. |
| [HoloCard](/holocard) | Adds rainbow foil, like a rare trading card. It stays flat. |
| [MagicCard](/magiccard) | Stays flat, and catches a soft light that it shares with the cards next to it. |

For foil on a card that tips, put HoloCard inside `<Tilt3D glare={false}>`, so there's only one light.

## How It Works (Pseudo-Code)

```
when the pointer moves over the card:
  if it's a finger: do nothing
  work out how far across and how far down it is
  turn that into two angles, and hand them to CSS

when the pointer leaves:
  go back to flat
```

## The Core Concept: From a Place to Two Angles

The script finds how far across the card the pointer is, from 0 at the left to 1 at the right. The middle is 0.5, and that should be flat. So it takes away 0.5, doubles it to get a number from -1 to 1, and multiplies by `maxTilt`:

```ts
(x - 0.5) * 2 * maxTilt; // -12° at the left edge, 0° in the middle, 12° at the right
```

It does the same from top to bottom. CSS turns the card with `rotateX` and `rotateY`, and `perspective` on the outside makes the far edge look smaller.

The outside never turns. The script measures that, because measuring a card that's already turning would give a different answer each time.

## Letting CSS Do the Smoothing

There's no animation loop. Each move only gives CSS a new angle, and a transition does the rest:

```css
.tfe-tilt-card {
	transition: transform 0.5s ease-out;
}
.tfe-tilt-card.tilted {
	transition-duration: 0.15s;
}
```

If the angle changes part-way through, a transition carries on from wherever the card is. So the card eases in when you arrive, keeps up as you move, and takes its time settling back.

## State Flow Diagram

```
          a mouse, trackpad or pen moves over it
  flat ──────────────────────────────────────────► tilted ──┐
   ▲                                                 │  ▲   │ it moves again
   │                 the pointer leaves              │  └───┘
   └─────────────────────────────────────────────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `Snippet` | — | The card to turn. It works best as one element. |
| `maxTilt` | `number` | `12` | How far the card turns when you point at its edge, in degrees. |
| `glare` | `boolean` | `true` | Whether light follows the pointer. |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `glareIntensity` | Gone. Use `glare={false}` to turn the light off. |
| `perspective`, `scale` | Gone. Each is one number in the component's CSS. |
| `reset` | Gone. It always settles back gently. |
| `class` | Gone. Put it inside an element of your own, and style that. |
| It moved on touch screens | It stays still, so cards don't jerk as people scroll past. |

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| Someone uses a touch screen | Nothing moves. A mouse or pen on the same device still works. |
| Someone prefers less motion | The card stays flat, and there's no light. |
| Someone uses a keyboard | Links and buttons inside work as usual. The card doesn't tip. |
| JavaScript is turned off | It's an ordinary card. |
| The card has rounded corners | The light copies them from the first element inside. If the corners belong to something deeper, use `glare={false}`. |
| The card has its own `width` | On its own, that works. In a grid or a flex row, the light fills the whole space, so it spills past a narrower card. Set the width on something around Tilt3D instead. |
| The card has a `margin` | The light covers the margin too. Put the margin on something around Tilt3D instead. |
| It's in a grid or a flex row | It stretches, so the cards in a row match. Anywhere else, it's as wide as the card. |
| The card is white | You won't see the light, because it's white too. |
| Something inside uses `position: fixed` | It's placed inside the card while the card is tipped. CSS transforms always do this. |

## Dependencies

None beyond Svelte 5. The component works with or without Tailwind.

## File Structure

```
src/lib/components/Tilt3D.svelte                  # the component
src/lib/components/Tilt3D.md                      # this guide
src/lib/components/Tilt3D.test.ts                 # tests for the angles, and for touch
src/lib/components/Tilt3DTestHarness.test.svelte  # a card for those tests
tests/tilt3d.spec.ts                              # tests in real browsers
src/routes/tilt3d/+page.svelte                    # the demo page
```
