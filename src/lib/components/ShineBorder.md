# ShineBorder

## What Does It Do? (Plain English)

ShineBorder puts a thin frame round anything, and sends a light travelling round that frame. Use it to say "look here first": the plan you want people to pick, or the button you want them to press.

Picture a torch in the middle of a dark room, slowly turning. You put up a wall with only a narrow gap round the edge. All you see is a bright spot moving round the gap. That is exactly how this works.

## How It Works (Pseudo-Code)

```
draw your content
on top of it, draw a box of the same size:
    paint a sweep of colour round its centre, like a radar
    cut out the middle, so only a thin frame is left
    let clicks pass straight through
forever:
    turn the sweep from 0 to 360 degrees
if the visitor prefers less motion:
    do not turn it
```

There is no JavaScript doing this. Svelte writes your props into CSS once, and the browser does the rest.

## The Core Concept: A Hollow Frame

CSS borders cannot hold a moving gradient, so we make our own frame from a full box with a hole in it.

A CSS **mask** decides which parts of an element you can see. We use two:

```css
mask:
	linear-gradient(black, black) content-box, /* only the middle */
	linear-gradient(black, black);             /* everything */
mask-composite: exclude;                       /* keep where they differ */
```

Everything, minus the middle, leaves the edge. The edge is as thick as the padding, and the padding is `borderWidth`.

The hole is a real hole. Your own background shows through, so it works on white, black or a photo.

## CSS Animation Strategy

The light moves because we animate an angle:

```css
@property --shine-angle {
	syntax: '<angle>';
	inherits: false;
	initial-value: 0deg;
}
```

Without `@property`, the browser sees `--shine-angle` as plain text. It cannot find a halfway point between two pieces of text, so the light would jump. Once it knows this is an angle, it can glide from 0 to 360 degrees.

## State Flow Diagram

```
   props ──► CSS variables ──► light travels ──► one lap ──┐
                                    ▲                      │
                                    └──────────────────────┘

   visitor prefers less motion ──► light stays still, frame stays visible
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `color` | `string` | `'#146ef5'` | Colour of the light. Any CSS colour works. |
| `colorTo` | `string` | same as `color` | Colour the tail fades into. Set it for a two-tone light. |
| `duration` | `number` | `3` | Seconds for one lap. Bigger is slower. |
| `borderWidth` | `number` | `2` | How thick the frame is, in pixels. |
| `borderRadius` | `number` | `8` | How round the corners are, in pixels. |
| `paused` | `boolean` | `false` | Holds the light where it is. |
| `children` | `Snippet` | none | Whatever you put between the tags. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Your content has square corners | They can poke past the rounded frame. Give your content a `border-radius` of `borderRadius` minus `borderWidth`. |
| A very wide, short box | The light looks faster along the long sides, because it turns at a steady angle rather than a steady speed. |
| `borderWidth` is 0 | There is no frame left to light, so you see nothing. |
| `duration` is 0 | The light stands still. |
| The visitor prefers reduced motion | The light stops. The frame stays visible, lit from one side. |
| Lots of them on one page | Each one repaints as it moves. One or two is best, for speed and for effect. |
| Upgrading from the older version | The content no longer gets a white background. Add your own if you relied on it. |

## Dependencies

None. Copy `ShineBorder.svelte` into a Svelte 5 project and it works.

## File Structure

```
src/lib/components/ShineBorder.svelte       # the component: this is all you need
src/lib/components/ShineBorder.md           # this page
src/lib/components/ShineBorder.test.ts      # tests
src/routes/shineborder/+page.svelte         # demo
```
