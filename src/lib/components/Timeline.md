# Timeline

## What Does It Do? (Plain English)

Timeline tells a story in order: what happened, then what happened next. A line joins everything up, and draws itself as you scroll down.

It suits a history, a recipe, a travel plan, or how you came to own a goat.

## How It Works (Pseudo-Code)

```
make a numbered list
each item has a marker, a card, and the piece of line that leads to the next one

if there's room:  the line goes down the middle, and cards take turns on each side
if there isn't:   the line goes down the left, and every card sits beside it

items already on the screen:  arrive one after another
items further down:           wait, and arrive when someone scrolls to them
```

## The Core Concept: Every Item Draws Its Own Bit of Line

There isn't one long line. Each item draws the piece from its own marker to the next, so the line is always the right length, however tall the cards are.

It's also what makes the line seem to grow. As each item arrives, its marker pops up, its card slides in, and its piece of line stretches down to the next one.

## CSS Animation Strategy

CSS does all the moving. JavaScript only notices when an item comes onto the screen, and changes its class.

An item is only hidden once JavaScript has found it further down the page. If JavaScript never runs, nothing is hidden for good.

The two layouts come from a container query. That looks at how much room the timeline has, and not at how big the screen is, so it also works in a narrow column on a wide page.

## State Flow Diagram

```
                     ┌──────────────┐
   on the screen     │              │   further down the page
  ┌──────────────────│  page opens  │──────────────────┐
  │                  │              │                  │
  ▼                  └──────────────┘                  ▼
┌─────────────┐                                 ┌─────────────┐
│ arrives in  │                                 │ waiting     │
│ its turn    │                                 │ (hidden)    │
└─────────────┘                                 └──────┬──────┘
                                                       │ scrolled to
                                                       ▼
                                                ┌─────────────┐
                                                │ arrived     │
                                                │ (for good)  │
                                                └─────────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `items` | `TimelineItem[]` | — | What happened, in order. |

Each item has:

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `when` | `string` | — | A date, a time, or anything else, such as "After lunch". |
| `title` | `string` | — | What happened. |
| `text` | `string` | — | A bit more about it. |
| `icon` | `string` | a dot | What goes in the circle: a number, or one or two letters. |
| `href` | `string` | — | Makes the title a link. |
| `done` | `boolean` | `true` | Set it to `false` for things still to come. They get dotted lines. |

To change the colour of the line, set `--timeline-color` on whatever the timeline is inside.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `events` | `items` |
| `date`, and `dateFormat` | `when`, which is only text. For a real date, use `new Date('2026-03-01').toLocaleDateString()`. |
| `description` | `text` |
| `completed`, and `showProgress` | `done`. Things are done unless you say `done: false`. |
| `lineColor`, `markerColor`, and a `color` for each event | `--timeline-color` |
| `orientation="horizontal"` | Gone. Sideways scrolling hides most of a story. |
| `alignment` | Gone. It chooses by how much room it has. |
| `animation`, `animationDuration`, `animationDelay` | Gone. |
| `onEventClick` | Gone. Use `href` for a link. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Someone prefers less motion | Everything is there from the start. |
| Someone prints the page | Everything prints, wherever they've scrolled to. |
| JavaScript is turned off | The items arrive in turn, whether anyone can see them or not. |
| Someone uses a screen reader | It's a numbered list. Icons aren't read out, and things still to come say so. |
| A very long word | It breaks onto the next line. |
| Items change while someone's looking | They swap in place, without arriving again. |
| No items | Nothing shows. |
| It's in a flex row | It fills the room that's left. |
| It's inside something that shrinks to fit what's in it | It can end up with no width. Give that thing a width. |

## Dependencies

None beyond Svelte 5. The old version needed animejs.

## File Structure

```
src/lib/components/Timeline.svelte       the component
src/lib/components/Timeline.md           this guide
src/lib/components/Timeline.test.ts      unit tests
src/routes/timeline/+page.svelte         the demo
tests/timeline.spec.ts                   browser tests
```
