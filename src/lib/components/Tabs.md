# Tabs

## What Does It Do? (Plain English)

**Tabs are for choosing what to read. SegmentedControl is for giving an answer.** For a list of questions, where people open the one they want, use Accordion.

It shows a row of names. Press one, and what's below swaps to match. A line slides along to the name you chose.

**Think of it like:** a folder with dividers. All the pages are in there, and you turn to the ones you want.

## How It Works (Pseudo-Code)

```
draw a row of buttons, one for each tab
draw every panel, and hide all but the chosen one

when somebody presses a name, or an arrow key:
  choose that tab
  show its panel, and hide the rest

if the browser opens a hidden panel by itself (somebody searched for a word in it):
  choose its tab too

if a form won't send because of a box in a hidden panel:
  open that tab, and put the cursor in the box
```

## Every Panel Stays on the Page

A hidden panel is still there, so a half-written note isn't lost when people look at another tab.

It also means they all start at once. If one has a chart or a video in it, wait until it's needed:

```svelte
<script lang="ts">
  import Tabs from '#lib/components/Tabs.svelte';

  const tabs = [
    { id: 'words', label: 'The words' },
    { id: 'film', label: 'The film' }
  ];
  let active = $state('words');
</script>

<Tabs {tabs} bind:active label="My holiday">
  {#snippet panel(id)}
    {#if id === 'words'}
      <p>It rained.</p>
    {:else if active === 'film'}
      <!-- This only starts when they come and look. -->
      <video src="/rain.mp4" controls><track kind="captions" /></video>
    {/if}
  {/snippet}
</Tabs>
```

## Searching the Page

Hidden panels use `hidden="until-found"`. When people press Ctrl or ⌘ with F, a newer browser looks inside them as well, opens the one with the word in it, and Tabs chooses its name to match. Links to something inside a hidden panel work in the same way. Older browsers hide the panel and can't search it.

## In a Form

You can spread a form over several tabs. If somebody misses out a `required` box on a tab they can't see, that tab opens and the cursor goes to the box. Without this, the browser would refuse to send the form and never say why.

If your own code calls `checkValidity()` while people are typing, that opens the tab too. Read `form.matches(':valid')` instead.

## How the Line Slides

There's only one line, and nothing measures where it should go. The chosen name has `anchor-name: --chosen`, and the line's edges are set to that anchor's edges. When a different name is chosen, the edges change, and an ordinary CSS transition slides it there.

`anchor-scope` keeps that inside its own row, so tabs inside tabs each have their own line. Browsers from before 2026 may not know about anchors, and there the line doesn't slide.

## Colours

The names are the colour of the words around them, so they suit light and dark pages without being told. Set `--tabs-colour` on something around it to change the line.

## Coming From the Old Version

| Before | Now |
|---|---|
| `ariaLabel` | `label` |
| `orientation="vertical"` | `vertical` |
| `variant="pill"` | Gone. If it's a question with an answer, use SegmentedControl |
| A tab's `icon` | Put it in the label |
| A tab's `disabled` | Leave that tab out. One that nobody can open is a puzzle |
| `class` | Style something around it instead |
| Only the chosen panel was on the page | They all are. See above for how to wait |
| Arrow keys moved, then Enter chose | Arrow keys choose as they move |

## State Flow Diagram

```
 first tab ── press a name, or an arrow key ──► that tab
     ▲        search for a word in its panel       │
     │        change active yourself               │
     └────────────── the tab is taken away ────────┘
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `tabs` | `Tab[]` | — | Each has an `id` for your code, and a `label` for people to read. |
| `panel` | `Snippet<[string]>` | — | What goes below. It's given the `id` of the tab it's for. |
| `active` | `string` | the first tab | The `id` of the one that's showing. Use `bind:active`. |
| `vertical` | `boolean` | `false` | Puts the names down the side. |
| `label` | `string` | — | What the tabs are about. Screen readers say this. |

## Edge Cases

| Situation | What happens |
|---|---|
| `active` isn't one of the tabs | The first one shows. `active` keeps your word until somebody chooses. |
| A form has something missing on another tab | That tab opens. If something's missing on this one as well, this one comes first. |
| There isn't room for them all | They go on to the next line, and the line slides between the rows. |
| `vertical`, with no room beside the names | The panel goes underneath. |
| The page reads right to left | The first tab is on the right, and the left arrow goes on to the next. |
| Alt with an arrow key | Left to the browser, as it means "go back a page". |
| No JavaScript | Nobody can press a tab, so every panel shows, one after another. |
| High-contrast mode | The line is a border, so it stays. |
| Less motion | The line jumps instead of sliding. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/Tabs.svelte       the component
src/lib/components/Tabs.md           this guide
src/lib/components/Tabs.test.ts      quick tests
src/routes/tabs/+page.svelte         the demo
tests/tabs.spec.ts                   tests in real browsers
```
