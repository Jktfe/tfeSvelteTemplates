# SplitView

## What Does It Do? (Plain English)

SplitView gives two working areas adjustable space of their own. Use it for an inbox and a letter, or a file list and an editor. [BeforeAfter](/beforeafter) reveals two pictures occupying the same space.

Drag the double arrow or Tab to it and use the arrow keys. Home gives the first pane 20% and End gives it 80%. Press the minus button to hide the first pane. Plus brings it back at the same size.

```svelte
<script lang="ts">
  import SplitView from './SplitView.svelte';
  let share = $state(40);
</script>

<SplitView bind:primarySize={share} ariaLabel="Inbox width">
  {#snippet primary()}Inbox{/snippet}
  {#snippet secondary()}A letter from June{/snippet}
</SplitView>
```

## How It Works (Pseudo-Code)

1. Leave 44px for the join. Divide the rest between the two panes. At 40%, the grid uses 40 parts for the inbox and 60 for the letter.
2. Lay a native range input across the middle of that space. Only its thumb takes presses, so you can still click links and select text in either pane.
3. Use the same percentage for the grid and the slider’s spoken value. A container query handles resizing.

## State Flow Diagram

Drag or press an arrow → the browser changes the range → the grid follows → a parent using `bind:primarySize` gets the new percentage.

## Props Reference

| Prop | What it does |
| --- | --- |
| `primary`, `secondary` | Supply the two snippets shown above. |
| `primarySize` | First pane’s share, initially 40. The display rounds to whole percentages between 20 and 80. Bind it to remember changes. |
| `orientation` | Use `horizontal` for side by side (the default), or `vertical` for top and bottom. |
| `collapsed` | Bind this to show or hide the first pane in a wide layout. Starts false. |
| `ariaLabel` | Name the slider for a screen reader. Try “Inbox width” or “Preview height”. Defaults to “First pane size”. |
| `class` | Extra classes for the outer container. |

## Edge Cases

Below 27rem of available width, or with JavaScript disabled, both panes stack at their natural height. Scroll the page to read them. The join disappears and the saved settings apply again when there’s room.

In a wide layout, each pane scrolls independently. Set `--split-height` on a parent to change the default height of 24rem. A nested SplitView inherits that height. Set `--split-height` again on its wrapper if it needs less room. Allow enough height for the controls and both panes. Wrap long words and size pictures to fit their pane.

If a pane contains only text, give its content wrapper `tabindex="0"`, `role="group"` and a name such as `aria-label="Letter"` so keyboard users can focus it to scroll.

In right-to-left layouts the first pane starts on the right. Left moves the join left and Right moves it right. In a top-and-bottom layout Down moves it down and Up moves it up. Home and End work in either layout.

## Coming from the old version

`primarySize` now means a percentage. Replace stored pixel widths such as 280 with a share such as 40. Remove `minPrimary` and `maxPrimary`. The fixed limits keep space for both panes. Use the fold button in place of double-clicking the join. The control now has the browser’s slider role.

## Dependencies

Svelte 5 and CSS. Browsers without container queries or the scripting media feature get the stacked layout.

## File Structure

Copy `SplitView.svelte`. The sizes, styles and controls are all in that file.
