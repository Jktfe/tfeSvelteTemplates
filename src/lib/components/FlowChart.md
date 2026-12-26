# FlowChart

## What Does It Do? (Plain English)

FlowChart is a flow chart you can edit. Drag the boxes around, join them with arrows, and type in them. Everything works from a keyboard too.

It's for *making* a chart. To *write* one as a few lines of text, use TextDiagram. To explain something with cards that people explore, use ExplainerCanvas.

## How It Works (Pseudo-Code)

```
draw a line from the middle of one box to the middle of the next
draw the boxes on top, so they cover the ends of the lines
put an arrowhead half-way along each line

when someone changes anything:
    keep the old lists, for Undo
    make new lists with the change in them
```

## The Core Concept: Two Plain Lists

The whole chart is two lists, and nothing else:

```ts
let boxes = $state([
	{ id: 'kettle', text: 'Boil the kettle', x: 80, y: 64 },
	{ id: 'tea', text: 'Make the tea', x: 80, y: 184 }
]);
let arrows = $state([{ from: 'kettle', to: 'tea', text: 'when it clicks' }]);
```

An arrow only knows which boxes it joins. Where it goes is worked out from them, so it can never come loose.

`x` and `y` are the *middle* of a box. A box with more words grows equally up and down, so its middle stays put. That's why the arrows are right without measuring anything, even before JavaScript arrives.

## Saving a Chart

The chart is only two lists, so you can keep it as text. This page saves every change in the browser, and brings the chart back next time:

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import FlowChart, { type FlowArrow, type FlowBox } from '#lib/components/FlowChart.svelte';

  // The chart people see on their first visit.
  let boxes = $state<FlowBox[]>([{ id: 'start', text: 'Start here', x: 80, y: 80 }]);
  let arrows = $state<FlowArrow[]>([]);

  // Read the saved chart first…
  onMount(() => {
    const saved = localStorage.getItem('chart');
    if (saved) ({ boxes, arrows } = JSON.parse(saved));
  });

  // …then save it again whenever it changes.
  $effect(() => {
    localStorage.setItem('chart', JSON.stringify({ boxes, arrows }));
  });
</script>

<FlowChart bind:boxes bind:arrows label="My chart" />
```

Keep them in that order, or the first chart is saved over the one you wanted back. This only saves in one browser. To share charts between people, send the same text to your own server.

## How Undo Works

Nothing is ever changed in place. Moving a box makes a new list with a new box in it, and leaves the old list alone. So Undo only has to keep the old lists, and put them back:

```ts
past = [...past, { boxes, arrows }];
```

One drag is one undo, however far it went. While someone is typing, Ctrl+Z or ⌘Z undoes their typing, as it does everywhere else.

## Using It

| To do this | With a mouse or finger | With a keyboard |
|------------|------------------------|-----------------|
| Choose a box or an arrow | Press it. For an arrow, press its head. | Tab |
| Move a box | Drag it | Arrow keys |
| Type in it | Double-click, or the Type button | Enter. Enter again to finish, or Shift+Enter for a new line. |
| Join two boxes | Drag the dot to the other box. Or press Join, then the other box. | The Join button, then Tab to the other box, then Enter. Escape stops. |
| Add a box | The Add box button, or drag the dot to an empty space | The Add box button |
| Delete | The Delete button | Delete or Backspace |
| Undo | The Undo button | Ctrl+Z or ⌘Z |

## Changing the Colour

The boxes are a soft yellow. Set `--flow-chart-box` on anything around the chart:

```svelte
<div style="--flow-chart-box: light-dark(#dcfce7, #14432a)">
```

The words are dark in light mode and white in dark mode, so pick a pale colour and a deep one.

## State Flow Diagram

```
             press a box or arrow              Enter, or double-click
 nothing ────────────────────────► chosen ◄────────────────────────► typing
 chosen  ◄────────────────────────  │  ▲
             press empty paper      │  │ press the other box, or Escape
                               Join ▼  │
                                  joining
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `boxes` | `FlowBox[]` | — | The boxes: `{ id, text, x, y }`. Use `bind:` to get the changes back. |
| `arrows` | `FlowArrow[]` | — | The arrows: `{ from, to, text? }`. Use `bind:` to get the changes back. |
| `label` | `string` | `'Flow chart'` | What the chart is about, for screen readers. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| JavaScript is turned off | People can read the chart, but not change it. |
| A box is dragged past the top or left | It stops at the edge, where people can still reach it. |
| A box is dragged past the right or bottom | The paper grows. |
| Someone joins a box to itself, or joins the same two boxes twice | Nothing happens. The other direction is fine, and both arrows bend. |
| A box is deleted | Its arrows go too. Undo brings them all back. |
| An arrow has a lot of words | They wrap, and go behind any box they reach. Choose the arrow to see them all. |
| Someone presses undo while dragging | Nothing happens until they let go, so no step is lost. |
| Someone holds Delete or Enter down | It only counts once. |
| An arrow points to a box that isn't there, or is in the list twice | It isn't drawn, or it's drawn once. |
| The chart is wider than the screen | It scrolls inside its frame. |
| Someone scrolls with a finger | A finger on a box drags it. Anywhere else, it scrolls. |
| Someone uses a screen reader | Each box also says where it leads, such as "Goes to yes: Argue until the water is cold". |
| You change the lists yourself | The chart follows. Undo may bring back lists from before your change. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/FlowChart.svelte    the component
src/lib/components/FlowChart.md        this guide
src/lib/components/FlowChart.test.ts   unit tests
src/routes/flowchart/+page.svelte      the demo
tests/flowchart.spec.ts                browser tests
```
