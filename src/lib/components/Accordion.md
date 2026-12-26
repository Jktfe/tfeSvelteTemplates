# Accordion

## What Does It Do? (Plain English)

**An Accordion is a list of questions, and people open the one they want. Tabs show a few views of one thing, and one is always open.**

Press a question and its answer opens underneath. Open another, and the first one closes.

**Think of it like:** a row of drawers. You can read all the labels first, and only pull out the one you need.

## How It Works (Pseudo-Code)

```
draw a <details> for each question, with the answer inside it
give them all the same name

when somebody presses a question:
  the browser opens it, and closes any other with the same name

if a form won't send because of a box in a closed answer:
  open that one, and put the cursor in the box
```

## The Browser Does the Work

HTML has had `<details>` for years. Using it means you get all of this without writing it:

- Enter and Space open and close it.
- Screen readers say whether it's open.
- It works before any JavaScript arrives, and without it.
- A link to something inside a closed answer opens it. In newer browsers, searching the page (Ctrl or ⌘ with F) does too.

## Links, Lists and Pictures

`content` is plain words. For anything else, draw the answers yourself:

```svelte
<script lang="ts">
  import Accordion from '#lib/components/Accordion.svelte';

  const items = [
    { id: 'visit', title: 'Can we visit?', open: true },
    { id: 'lunch', title: 'What’s for lunch?', content: 'Please ask the seagull.' }
  ];
</script>

<Accordion {items}>
  {#snippet answer(item)}
    {#if item.id === 'visit'}
      <p>Yes. <a href="/book">Book a day</a>, and bring chips.</p>
    {:else}
      <p>{item.content}</p>
    {/if}
  {/snippet}
</Accordion>
```

`open` is only how it starts. After that it's up to whoever is reading, and changing `items` won't shut what they've opened.

## Knowing When One Opens

The browser sends a `toggle` event. It doesn't travel up the page like a click does, so listen for it on the way down, with `capture` on the end:

```svelte
<div ontogglecapture={(event) => console.log((event.target as HTMLDetailsElement).open)}>
  <Accordion {items} />
</div>
```

It's also sent for any that start open.

## In a Form

If somebody misses out a `required` box in a closed answer, it opens and the cursor goes to the box. Without this, the browser would refuse to send the form and never say why.

## Opening Smoothly

The answer sits in a grid row. Closed, the row is `0fr`, which is nothing. Open, it's `1fr`, which is as tall as the answer. CSS can slide between those two, so nothing has to be measured.

The row is `::details-content`, the browser's own name for the part that opens. It closes at once. If a long answer above closes while a new one opens, the page moves up, and the question somebody pressed could go off the top of the screen. Accordion scrolls the page to keep it where it was, and for that it needs to know where everything ends up.

Browsers from before 2025 may not know it, and there the answer appears at once.

## Colours

It's the colour of the words around it, so it suits light and dark pages without being told. Set `--accordion-colour` on something around it to change the arrows.

## Coming From the Old Version

| Before | Now |
|---|---|
| `defaultOpen={['a']}` | `open: true` on that item |
| `preventCollapseLast` | If one must always be open, that's Tabs |
| An item's `disabled` | Leave it out. A question nobody can open is a tease |
| `onToggle` | The browser's own `toggle` event. See above |
| `size="sm"` | Set `font-size` on something around it |
| `bordered={false}`, `class` | Gone. The file is short, so change its border there |
| `ariaLabel` | Put a heading above it, which everybody can read |

## State Flow Diagram

```
            press it, follow a link to something inside,
            or miss out a box in it
 closed ─────────────────────────────────────────────► open
    ▲                                                    │
    └────────── press it again, or open another ─────────┘
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `items` | `AccordionItem[]` | — | Each has an `id` for your code, a `title`, and its `content` in plain words. Add `open: true` for one that's open to begin with. |
| `multiple` | `boolean` | `false` | Lets several be open at once. |
| `answer` | `Snippet<[AccordionItem]>` | — | Draws each answer your own way. It's given the item. |

## Edge Cases

| Situation | What happens |
|---|---|
| Two items say `open: true`, without `multiple` | The first one is open. |
| A menu or a tooltip in an answer | It can stick out of the answer, once it has finished opening. |
| Two accordions on one page | Each has its own name, so they leave each other alone. |
| A very long question | It wraps beside the arrow. |
| A long answer above closes | The question they pressed stays where it was. Near the very top of a page there's nowhere left to scroll, so there it moves up a little, but stays in view. |
| A form has something missing in a closed answer | It opens. If something's missing in one that's already open, that one comes first. |
| An older browser that doesn't know about sharing a `name` (before about 2024) | Several can be open at once. |
| One starts open, and somebody opens another before the JavaScript arrives | The one that starts open wins, and theirs closes. With `multiple`, both stay open. |
| No JavaScript | It all works, apart from the help with forms. |
| High-contrast mode | The arrow and the lines are borders, so they stay. |
| Less motion | It opens and closes at once. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/Accordion.svelte       the component
src/lib/components/Accordion.md           this guide
src/lib/components/Accordion.test.ts      quick tests
src/routes/accordion/+page.svelte         the demo
tests/accordion.spec.ts                   tests in real browsers
```
