# PixelTrail

## What Does It Do? (Plain English)

PixelTrail makes the mouse leave a trail that fades away. It can be a line of square pixels or a glowing comet. Wrap it round a section, and everything inside works as it did before.

## How It Works (Pseudo-Code)

```
when the hand moves:
  has it gone far enough to need another mark? if not, wait
  add marks all along the way it came
  over the limit? drop the oldest
CSS shrinks and fades each mark
when a mark has faded:
  take it out of the page
```

## The Core Concept: Fill In the Gaps

A browser doesn't report every place the mouse has been. Move quickly, and it might tell us about one place and then another 200 pixels away. One mark for each report would leave big holes, so the script draws marks at even steps along the line between the two.

```ts
const steps = Math.floor(Math.hypot(hand.x - from.x, hand.y - from.y) / gap);
```

The same line ignores a hand that's hardly moved. Then `steps` is 0, and there's nothing to draw.

## CSS Does the Moving

The script only says where each mark goes. After that, a CSS animation does everything, and `animationend` says when to tidy up. While the hand is still, nothing runs.

A comet's marks overlap, and `mix-blend-mode: screen` makes them brighter where they do. Each one also drifts off its own way, which is what makes it sparkle.

## Using It With ClickSpark

Put `ClickSpark` inside, and stars fly wherever people click. It works round the outside too.

```svelte
<PixelTrail comet>
	<ClickSpark shape="star" color="#fde68a">
		<section>…</section>
	</ClickSpark>
</PixelTrail>
```

## State Flow Diagram

```
          the hand moves far enough
 empty ────────────────────────────▶ drawing ──┐ more marks, up to `length`
   ▲                                   │  ▲────┘
   │                                   │ the hand stops or leaves
   └───────── the last mark fades ◀────┘
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | — | What people move across. |
| `comet` | `boolean` | `false` | A soft, glowing tail instead of square pixels. |
| `colors` | `string[]` | three golds | Any CSS colours. The trail goes through them in turn. |
| `size` | `number` | `10`, or `30` for a comet | How big each mark is, in pixels. |
| `length` | `number` | `80` | The most marks there can be at once. More makes a longer tail. |

## Coming From the Old Version

| Before | Now |
| --- | --- |
| `size="small"`, `"medium"` or `"large"` | `size={4}`, `{8}` or `{16}` |
| `palette="cyber-cyan"` | `colors={['#00f0ff', '#00bfff', '#0080ff']}` |
| `palette="sunset-warm"` | `colors={['#ffea00', '#ff8c00', '#ff3d6e']}` |
| `palette="mono-white"`, which couldn't be seen on a white page | `colors={['#ffffff', '#f0f0f5', '#dcdce6']}` |
| `trailLength` | `length` |
| `duration` | Gone. Change the seconds in the CSS. |
| `class` | Gone. Put your class on what's inside. |
| The helpers, such as `pickPalette` | Gone. |

## Edge Cases

| Situation | What happens |
| --- | --- |
| There's a link, a button or some words under the trail | They all work. Presses go straight through. |
| Somebody waves wildly | There are never more marks than `length`. |
| Somebody uses a touch screen | A sideways swipe leaves a trail. Swiping up or down scrolls the page. |
| The page scrolls under a still hand | Nothing is drawn. |
| Someone prefers less motion | Nothing is drawn. |
| JavaScript is off | Your section is there, without a trail. |
| Somebody uses a screen reader | It skips the trail. |
| The page has a light background | The comet is paler. It's at its best on a dark one. |
| It's inside a carousel that people swipe sideways | Don't use it there. The swipe would draw, and not move the carousel. |
| It's inside something that's been scaled or turned | Don't use it there. The trail comes out in the wrong place. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/PixelTrail.svelte   # the component
src/lib/components/PixelTrail.md       # this guide
src/lib/components/PixelTrail.test.ts  # unit tests
tests/pixeltrail.spec.ts               # tests in real browsers
src/routes/pixeltrail/+page.svelte     # the demo page
```
