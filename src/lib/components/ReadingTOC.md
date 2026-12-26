# ReadingTOC — Technical Logic Explainer

## What Does It Do? (Plain English)

ReadingTOC is a table of contents that writes itself. It looks through your page for headings, lists them as links, and highlights the section you're reading.

It comes in three shapes: a list beside the page, a row of links along the top, or a drawer that opens from a button in the corner.

## How It Works (Pseudo-Code)

```
find the part of the page called `target`
for each heading in it:
  if it has no id, make one from its words
  add a link to the list

when the headings change:
  make the list again

when the reader scrolls:
  find the last heading that has reached the top of the window
  highlight its link
```

## The Core Concept: Ordinary Links

Each entry is a plain link, such as `<a href="#boil-the-water">`. The browser already knows what to do with it:

- It scrolls to the heading with that id.
- It puts the section in the address, so people can share it.
- The Back button returns to where the reader was.
- For someone using a keyboard, Tab carries on from the new section, not from the list.

The component adds nothing to the click, except that it closes the drawer. CSS makes the scrolling smooth, but only while someone is using the list, so the rest of your site keeps its own behaviour.

## The Highlight That Slides

There's only one highlight. CSS anchor positioning attaches it to the current link:

```css
a[aria-current] {
	anchor-name: --current; /* "I'm the one to follow" */
}

ol::after {
	position: absolute;
	position-anchor: --current;
	top: anchor(top); /* line up with the link */
	height: anchor-size(height); /* match its height */
	transition: 0.25s;
}
```

When the name moves to another link, the highlight slides there. No JavaScript measures anything. Browsers without this feature colour in the current link instead.

## Pages with a Fixed Header

If a header stays at the top of your page, tell both the list and the browser how tall it is. Otherwise, headings stop underneath it.

```svelte
<ReadingTOC target="article" offset="5rem" />

<style>
	:global(html) {
		scroll-padding-top: 5rem;
	}
</style>
```

## State Flow Diagram

```
 headings on the page ──► list of links ──► reader scrolls or picks a link
          ▲                                             │
          │                                             ▼
  page content changes                     last heading to reach the top
                                                        │
                                                        ▼
                                             highlight slides to its link
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `target` | `string` | `'main'` | CSS selector for the part of the page to read headings from. |
| `levels` | `number[]` | `[2, 3, 4]` | Which headings to list: 2 means h2, 3 means h3. |
| `variant` | `'rail' \| 'top' \| 'drawer'` | `'rail'` | A list beside the page, a row of links along the top, or a button in the corner. |
| `title` | `string` | `'On this page'` | The heading of the list, and the words on the drawer's button. |
| `offset` | `string` | `'1rem'` | Gap to leave above the rail or the row. Raise it if your page has a fixed header. |
| `headings` | `Heading[]` | — | Give the list yourself, and the links work before JavaScript loads. Each needs an `id`, `text` and `level`. |

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| Two headings have the same words | They get different ids, such as `notes` and `notes-2`. |
| A heading is renamed | The list shows the new words. Its id stays the same, so shared links still work. |
| There are no headings | Nothing is shown. |
| The last sections are too short to reach the top | At the end of the page, the one the reader chose is highlighted, or else the last. |
| Someone opens a shared link to a section | The page goes there once its fonts have loaded. |
| The window is narrower than 48rem | The rail becomes an ordinary list where you put it, so it can't cover the page. |
| The drawer's button isn't in the corner of the window | Something around it uses `transform`, `filter` or `contain`, which traps fixed elements. Put the drawer outside it, near the end of your page. |
| Someone prefers less motion | Links jump straight to their section, and the highlight doesn't slide. |
| The article scrolls inside a box | The links work, but the highlight follows the window, not the box. |

## Dependencies

None beyond Svelte 5. The component works with or without Tailwind.

## File Structure

```
src/lib/components/ReadingTOC.svelte     # the component
src/lib/components/ReadingTOC.md         # this guide
src/lib/components/ReadingTOC.test.ts    # tests for building the list
tests/reading-toc.spec.ts                # tests in real browsers
src/routes/readingtoc/+page.svelte       # the demo page
```
