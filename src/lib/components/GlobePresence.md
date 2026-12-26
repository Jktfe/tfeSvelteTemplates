# GlobePresence

## What Does It Do? (Plain English)

Show where your team, shops or customers are. Drag sideways to turn the globe.
City names sit on solid labels in both day and night views. A text list includes
the places on the far side too.

## How It Works (Pseudo-Code)

```
Convert each latitude into a height and the radius of its parallel.
Subtract the viewing longitude from each point’s longitude.
Draw the points on the near side, then the pins.
Try each name to the right of its pin, then to the left.
```

The dotted map samples the Natural Earth world map at three-degree intervals.
It gives geographical context. Small islands may disappear at this resolution.

## State Flow Diagram

```
In view → rotate → drag to take control → release to resume
Off screen or paused → stop the frame loop → redraw on changes
```

## Props Reference

| Prop | Default | Purpose |
| --- | --- | --- |
| markers | [] | Give each city a unique id, name, lat and long in degrees. South and west are negative. |
| autoRotate | true | Set to false to keep the globe still between drags. |
| rotationSpeed | 0.005 | Radians per 60 Hz frame. Negative values reverse the spin. |
| interactive | true | Allow dragging and hovering. |
| theme | dark | Choose dark or light independently of the page. |
| class | empty | Add a class to the square container. |

A marker can have a custom pin colour in `color`, a short `label` in place of
its name and a numeric `value` for your own use. Hovering shows the full name.

For keyboard access, put city buttons alongside the globe. Bind the component
with `bind:this={globe}` and call `globe.turnTo(city.long)` on activation.
Set `autoRotate` to false at the same time to keep the city in view.

## Edge Cases

Labels that would cover a pin, another label or the edge are omitted.
Keep a visible city list if every name is important. Reduced motion disables
automatic rotation. A finger can still turn the globe or scroll the page vertically.

## Dependencies

Only Svelte. The map is built in and stays offline.

## File Structure

Copy `GlobePresence.svelte` into your components folder. The sample on the
page uses the browser’s Intl.DateTimeFormat for local times.
