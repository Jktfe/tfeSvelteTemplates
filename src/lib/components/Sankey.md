# ExpandableSankey

## What Does It Do? (Plain English)

It shows where something went. Sunday goes in on the left, and comes out on the right as sleep, cooking and forty minutes of your novel. The thicker the band, the more of it there was.

Press a box with an arrow to see inside it. Press it again, and everything inside joins back into one.

On a phone, it's a list instead. A diagram this wide would be unreadable there, and the list says exactly the same things.

Use it for time, money, or anything else you can add up. For a few amounts that don't go anywhere, a bar chart is easier to read.

## How It Works (Pseudo-Code)

```
for each amount you gave:
  which box can people see it leave?    the closed box round it, or itself
  which box can people see it arrive?   the same again
  add it to the band between those two

put each box one column after whatever leads to it
make each box as tall as its total
put it level with whatever leads to it, if there's room
draw a curved band for everything that goes from one box to another

the page is always a nested list
if it's at least 32rem wide:
  CSS puts each row in its place, and shows the bands behind them
```

## You Only Give It the Smallest Amounts

```svelte
{ source: 'sunday', target: 'dogs', value: 160 },
{ source: 'sunday', target: 'boilers', value: 85 },
```

Dogs and boilers are both inside `phone`, so a closed "On my phone" says 245. Nobody typed 245 in. It's added up every time, so it can't disagree with what's inside.

If you also said that 245 went from `sunday` to `phone`, it would all be counted twice. While you're developing, a warning in the browser's console tells you when that looks likely.

## It's a List First

Every box is a row in a list, and every box that opens is a real button inside it. That gives you a lot for nothing:

- **Tab** goes from button to button, and Enter or the space bar opens one.
- **Screen readers** say the name, the total and whether it's open, then where it went: "Asleep 9h 30m. Needed it 8h, No idea 1h 30m."
- **Without JavaScript,** the page still shows everything. Only the buttons need it.
- **Nothing measures the page.** A CSS container query chooses the list or the diagram, by the width of the space it's in and not the width of the window.

The bands are only for looking at, so screen readers skip them.

## The Order Is Yours

Boxes are drawn in the order you list them, from the top. If two bands cross and you'd rather they didn't, swap two boxes. Boxes never change places by themselves when somebody opens one, so people don't lose their place.

## State Flow Diagram

```
            press the box
┌────────┐ ───────────────► ┌──────────────────────────┐
│ closed │                  │ open                     │
│ one    │                  │ a new column shows what's│
│ total  │ ◄─────────────── │ inside, and where it went│
└────────┘  press it again  └──────────────────────────┘

Starts closed, unless its node says expanded: true.
```

## Props Reference

| Prop | Type | Default | What it does |
|------|------|---------|--------------|
| `nodes` | `SankeyNode[]` | required | The boxes, drawn in this order from the top. |
| `links` | `SankeyLink[]` | required | How much goes from one box to another: `{ source, target, value }`. Only give the smallest amounts. |
| `label` | `string` | required | What it's about. Screen readers say it. |
| `format` | `(value: number) => string` | `1,234` | Turns a number into words, such as £20 or 2h 40m. |
| `height` | `number` | `400` | Roughly how tall the diagram is, in pixels. It grows as people open boxes. The list ignores it. |

Each node can have:

| Part | Type | What it does |
|------|------|--------------|
| `id` | `string` | A name of its own, for `links` and `parent` to use. |
| `label` | `string` | What people see. |
| `parent` | `string` | The `id` of the box it's inside. Boxes can go inside boxes that are inside boxes. |
| `expanded` | `boolean` | Starts open. |
| `color` | `string` | Any CSS colour. Without one, it matches the box it's inside, or gets one of eight. |

## Moving From the Old Version

The old one needed Unovis. You can remove `@unovis/svelte` and `@unovis/ts`, and delete `sankeyData.ts`, if nothing else uses them.

**Take out any total that you'd typed in for a closed box.** This is the one that matters, as they'd be counted twice.

| Before | Now |
|--------|-----|
| `{ source: 'coal', target: 'homes', value: 6 }`, as well as the same 6 from the power stations inside `coal` | Delete it. Keep the ones from the power stations. |
| `{ source: 'coal', target: 'plant-a', value: 8 }`, where `plant-a` is inside `coal` | Keep it. It works either way. |
| `expandable: true` | Delete it. A box with something inside it always opens. |
| `expanded: true`, which did nothing | It works. |
| No `label` | Say what the diagram's about, such as `label="Where our energy goes"`. |
| `height`, 600 unless you said | 400 unless you say, and the diagram can grow. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| The space is less than 32rem wide | It's a list. |
| Someone doubles the size of their text | It becomes a list sooner, so names still fit. |
| A box is tiny | It still gets room for its name, though its block stays the true size. |
| More goes into a box than comes out | The box is as tall as the bigger one, with a gap where the rest went. |
| A link uses an `id` that isn't there | It's left out. |
| Things go round in a circle | The link that goes back isn't drawn, and a warning tells you while you're developing. A Sankey only goes one way. |
| Something leaves a group, then comes back to another box in it | That's a circle too, as everything enters through the group's own box. The band coming back isn't drawn, whether the group is open or closed. To see it, take the second box out of the group. |
| There are lots of boxes | Up to five columns, with ten boxes in each, is still readable if the names are short. For hundreds, use a chart library. |
| Someone has asked for less motion | Boxes change at once, with no sliding. |
| An older browser | Everything works, and changes at once with no sliding. |

## Dependencies

None. It's one file, with nothing to install.

## File Structure

```
src/lib/components/ExpandableSankey.svelte   the component
src/lib/components/Sankey.md                 this guide
src/routes/sankey/+page.svelte               the demo
```
