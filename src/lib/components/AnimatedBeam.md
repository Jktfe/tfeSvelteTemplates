# AnimatedBeam — Technical Logic Explainer

## What Does It Do? (Plain English)

AnimatedBeam joins things up with lines, and sends a pulse of light along each one. When the light lands, whatever it reaches gives a little jump.

It suits a picture of what leads to what: sun, rain and bees make strawberries, strawberries make jam, and jam ends up on your jumper.

## How It Works (Pseudo-Code)

```
for each link:
  find the two things it joins
  draw a faint curve between them
  draw a light on the same curve, waiting just before the start

all together, for ever:
  move every light from the start of its curve to the end
  make everything that a light has reached jump
```

## The Core Concept: A Dash Is a Light

SVG can draw a line as dashes. This one has a single dash, and then a gap that's longer than the line, so you only ever see one.

```css
stroke-dasharray: 16px 300px; /* one dash, then a very long gap */
stroke-dashoffset: 16px; /* just before the start */
```

Changing `stroke-dashoffset` slides the dash along the curve. Six of them move together: a long thin tail, a shorter and thicker one, three for the soft glow, and a bright spark at the front. The last four have almost no length, and with round ends that makes a circle.

`pathLength="100"` tells the browser to count every line as 100 long, whatever its real length. So the same dashes fit them all, and nothing gets measured.

## Passing It On

Every light sets off at the same moment and takes the same time. So the light from the sun reaches the strawberries just as the next one leaves for the jam. It looks as if each thing sets off the next, but nothing is keeping track.

## Where Things Go

The picture is always 100 wide, and `height` tall. So `x: 50` is halfway across on any screen. The circles and lines are sized the same way, and shrink with the picture. The labels shrink too, but never below 11px.

## State Flow Diagram

```
  light waits        light runs         light lands
  at the start ────► along the line ──► and the circle jumps
       ▲                                      │
       └──────────────────────────────────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `nodes` | `BeamNode[]` | — | The things to join: `{ id, x, y, icon?, image?, label? }`. `image` is a picture that fills the circle; without one, `icon` is a letter or two. |
| `links` | `BeamLink[]` | — | Where the light goes: `{ from, to, color? }`. |
| `height` | `number` | `40` | How tall the picture is. It's always 100 wide. |
| `seconds` | `number` | `2` | How long the light takes to get there. |
| `paused` | `boolean` | `false` | Holds the light where it is. |

Set `--beam-color` in your CSS to change the colour of every light that hasn't got its own.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `width={600} height={400}`, with `x` up to 600 | The picture is 100 wide. Divide `x`, `y` and `height` by 6. |
| `connections` | `links` |
| `bidirectional` | Add a second link the other way round. The two lines bow apart. |
| `beamColor` | `--beam-color` in CSS, or `color` on a link. |
| `beamSpeed` | `seconds` |
| Plain dots | Every node has an `icon` or an `image`. |
| `beamWidth`, `nodeSize`, `nodeColor`, `gradient` | Gone. |
| Sample data when you leave everything out | `nodes` and `links` are required. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| A link names something that isn't there | It isn't drawn, and the rest still work. |
| One thing is straight above another | The line runs through the top one's label. Move one of them sideways a little, or leave that label out. |
| Light goes both ways | Each line bows out to its own side. |
| There are lots of links | Up to about 20 stays smooth, even on a slow computer. With 40, a slow one starts to struggle. |
| A label is long | It wraps. Leave about 20 between things, so that labels have room. |
| Someone prefers less motion | The lines are lit from end to end, and nothing moves. |
| Someone uses a screen reader | They get a list, such as "Sun, goes to Strawberries". |
| JavaScript is turned off | Everything still works. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/AnimatedBeam.svelte   # the component
src/lib/components/AnimatedBeam.md       # this guide
src/lib/components/AnimatedBeam.test.ts  # unit tests
tests/animatedbeam.spec.ts               # tests in real browsers
src/routes/animatedbeam/+page.svelte     # the demo page
```
