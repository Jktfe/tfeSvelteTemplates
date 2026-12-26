# CommandK — Technical Logic Explainer

## What Does It Do? (Plain English)

Press ⌘K on a Mac, or Ctrl+K anywhere else, and a search box appears over the page. Type a few letters, press Enter, and you're there. It can go to a page, or do something such as "Print this page".

Put it in your root layout once, so it works on every page. Phones have no ⌘ key, so give people a button as well.

## How It Works (Pseudo-Code)

```
when ⌘ or Ctrl is held and the hotkey is pressed:
  open it, or close it if it's already open

when it opens:
  empty the search box, and highlight the first item

while someone types:
  keep the items that have every word
  put the best first, and highlight it

on ↑ or ↓:  move the highlight
on Enter:   click the highlighted item

when an item is clicked:
  close, then follow its link or run its action
```

## The Core Concept: Which Match Comes First?

An item is found if every word is somewhere in its name, description or keywords, in any order. Capitals and accents don't matter, so "cafe" finds "Café". Then three rules decide its place:

```ts
if (plain(label).startsWith(words.join(' '))) return 1; // Its name starts with the words.
if (hasAll(label)) return 2; // They're somewhere in its name.
return 3; // They're in its description or keywords.
```

So "card" finds CardStack first, then StatCard, then anything that only mentions a card. Items in the same place keep the order you gave them.

The headings disappear while someone types. Otherwise the best match could end up halfway down, under its own heading.

## What the Browser Does for Us

`showModal()` opens the browser's own `<dialog>`. That one call:

- puts focus in the search box, and puts it back where it was afterwards
- keeps Tab inside
- closes on Escape
- puts it above everything else, with no `z-index`

## One Highlight, Two Ways to Move It

Your cursor never leaves the search box. The arrow keys and the mouse both move the same highlight, and Enter chooses it. `aria-activedescendant` tells screen readers which item that is, so they can read it out.

Items with an `href` are real links. SvelteKit handles them as it does any other, and ⌘-click opens a new tab.

## State Flow Diagram

```
            hotkey, or open = true
  closed ───────────────────────────► open ──┐
    ▲                                  │  ▲   │ type: find items, highlight the best
    │  Escape, ✕, a click outside,     │  └───┘ ↑ ↓: move the highlight
    │  the hotkey, or choosing an item │
    └──────────────────────────────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `items` | `CommandItem[]` | — | The pages and actions to choose from. |
| `open` | `boolean` | `false` | Whether it's open. Use `bind:open` to open it from your own button. |
| `hotkey` | `string` | `'k'` | The key that opens it, along with ⌘ or Ctrl. |
| `label` | `string` | `'Search'` | What the search box says until someone types. Screen readers use it too. |

Each item can have:

| Part | Description |
|------|-------------|
| `label` | Its name. The only part you always need. |
| `href` | Where it goes… |
| `action` | …or what it does. |
| `description` | A few more words, shown under the name. |
| `keywords` | Other words that should find it. Nobody sees these. |
| `group` | The heading to list it under. Keep items with the same heading together. |

To change the colours, edit the ones at the top of its `<style>`.

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `sections` | `items`, in one flat list. Give each item a `group` instead. |
| An item's `id` | Gone. |
| A section's `icon` | Gone. Put it in the `group`, if you like. |
| `hotkey="mod+k"` | `hotkey="k"` |
| `placeholder`, `ariaLabel` | `label` |
| `emptyMessage` | Gone. It says what it couldn't find. |
| `onNavigate` | Gone. Links work by themselves. For anything else, use an `action`. |
| Content inside it | Gone. |
| `--ck-…` colours | Gone. Change them in the component. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Nothing matches | It says so, and screen readers are told as well. |
| `items` is empty | It says there's nothing here yet. |
| Someone holds a key down | It only opens, closes or chooses once, even when choosing puts the keyboard back on the button that opened it. |
| The screen is narrower than `30rem` | Long descriptions end in "…", so more items fit above a phone's keyboard. |
| An item is the page you're on | It says "You are here". |
| There are two on a page | Give each its own `hotkey`. While one is open, the other's does nothing. |
| Someone is writing Japanese or Chinese | The Enter that finishes a word doesn't choose an item. |
| Someone selects text and lets go outside | It stays open. |
| An action moves focus, or opens something else | That works, because this closes first. |
| Someone prefers less motion | It appears at once, without sliding. |
| JavaScript is turned off | It can't open, so make sure your pages have ordinary links too. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/CommandK.svelte                  # the component
src/lib/components/CommandK.md                      # this guide
src/lib/components/CommandK.test.ts                 # tests for finding items
src/lib/components/CommandKTestHarness.test.svelte  # a small list for those tests
tests/commandk.spec.ts                              # tests in real browsers
src/routes/commandk/+page.svelte                    # the demo page
```
