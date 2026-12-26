# Drawer — Technical Logic Explainer

## What Does It Do? (Plain English)

A panel slides in from the edge of the screen, over the page. Use it for a menu, a set of filters, a short form, or a phone-style sheet from the bottom.

While it is open, the page behind is dimmed and can't be scrolled or clicked. Press Esc or click the dimmed area, and it slides away and leaves you where you were.

## How It Works (Pseudo-Code)

```
when open becomes true:
  put the content on the page, if this is the first time
  dialog.showModal()

when open becomes false:
  dialog.close()
  call onClose
  leave the content where it is, out of sight

on Esc, or a click outside:
  set open to false, unless the drawer is persistent
```

## What the Browser Does for Us

The drawer is a native `<dialog>` opened with `showModal()`. That one call:

- moves focus to the first button, link or field, and back to where it was afterwards
- stops the page behind from being clicked or tabbed to
- closes on Esc, and only the top layer if something else is open over the drawer
- puts the drawer above everything else, with no `z-index`

The last point matters more than it sounds. An ordinary `position: fixed` panel can get trapped inside a parent that has a `transform`. A dialog always uses the whole screen.

One line of CSS holds the page still while it is open:

```css
:global(html:has(.drawer[open])) { overflow: hidden; }
```

## CSS Animation Strategy

A closed drawer waits just off the screen, and an open one doesn't:

```css
.drawer       { translate: var(--off-screen); transition: translate 280ms; }
.drawer[open] { translate: none; }
```

Each edge only has to say where "off the screen" is, such as `100% 0` for the right. Two newer pieces of CSS do the rest:

- **`@starting-style`** tells the browser where to start from when the drawer opens.
- **`overlay`** keeps it on top of the page while it slides away.

Neither is needed for it to work. Without them it opens or closes at once.

## What's Inside Stays There

The content is put on the page the first time the drawer opens. After that it stays, hidden, so one stray tap outside doesn't lose a half-written letter. While it's shut, the keyboard and screen readers can't get in.

**If you want it fresh each time,** such as an empty form or the newest messages, count the openings and put `{#key}` round what's inside. Anything in there starts again, and its `onMount` runs again:

```svelte
<script lang="ts">
	import Drawer from '#lib/components/Drawer.svelte';

	let open = $state(false);
	let timesOpened = $state(0);

	function openIt() {
		timesOpened += 1;
		open = true;
	}
</script>

<button type="button" onclick={openIt}>Write to the goose</button>

<Drawer bind:open ariaLabel="Write to the goose">
	{#key timesOpened}
		<textarea aria-label="Your letter"></textarea>
	{/key}
</Drawer>
```

Don't use `{#if open}` for that. The drawer would be empty while it slides away.

**A video carries on playing,** so stop it when the drawer closes:

```svelte
<script lang="ts">
	import Drawer from '#lib/components/Drawer.svelte';

	let open = $state(false);
	let film = $state<HTMLVideoElement>();
</script>

<button type="button" onclick={() => (open = true)}>Watch the film</button>

<Drawer bind:open ariaLabel="The goose film" onClose={() => film?.pause()}>
	<video bind:this={film} src="/goose.mp4" controls></video>
</Drawer>
```

## Coming From the Old Version

| Before | Now |
| --- | --- |
| What's inside was taken away each time it shut | It stays. To start again each time, use `{#key}`, as above. |
| `onMount` inside it ran every time it opened | It runs once, the first time. `{#key}` makes it run every time. |

## Theming

It follows `data-theme` on the page or a surrounding section, and the system setting when there is neither. See [Theming](../../../docs/THEMING.md). Set any of these on `body .drawer.drawer`:

| Token | Light | Dark |
| --- | --- | --- |
| `--drawer-bg` | `#ffffff` | `#18191c` |
| `--drawer-fg` | `#111827` | `#f6f5f1` |
| `--drawer-edge` | 5% black | 12% white |

Is your own site light only? Put the drawer inside `<div data-theme="light">`, so its panel stays white.

## State Flow Diagram

```
              open = true
  CLOSED ────────────────────► OPEN
    ▲                            │
    │  content stays, hidden     │ open = false, Esc,
    │                            │ or a click outside
    └──────── SLIDING AWAY ◄─────┘
                                   persistent: only open = false
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | `false` | Bindable. Set it from your own button. |
| `position` | `'left' \| 'right' \| 'top' \| 'bottom'` | `'right'` | The edge it slides from. |
| `size` | `number \| string` | `320` | Width on the left or right, height at the top or bottom. A number means pixels. Never more than 90% of the screen. |
| `persistent` | `boolean` | `false` | Ignore Esc and clicks outside. Give people a button that closes it. |
| `ariaLabel` | `string` | `'Drawer'` | Name for screen readers. |
| `ariaLabelledBy` | `string` | none | The `id` of a heading to use as the name instead. |
| `onClose` | `() => void` | none | Called once each time it closes, however it was closed. |
| `children` | `Snippet` | none | What goes in the drawer. |
| `class` | `string` | `''` | Extra class for the panel. |

## Edge Cases

- **Forms:** what people typed is still there next time, even after a stray tap outside. See "What's Inside Stays There".
- **Inside a bigger form of your own:** once it has been opened, what's in the drawer is sent with that form, even while it's shut. But an empty `required` box in a shut drawer stops the form from being sent, and nobody can see why. Check that box yourself, or put a form of its own in the drawer.
- **Selecting text and letting go outside:** the drawer stays open. Only a click that starts and ends outside closes it.
- **A file picker inside:** cancelling it does not close the drawer.
- **Opened again while sliding away:** it turns round and comes back.
- **Pop-ups and toasts outside the drawer:** they appear behind it, because an open dialog is always on top.
- **Holding Enter a moment too long:** it opens once, or closes once.
- **Reduced motion:** it fades instead of sliding.

## Dependencies

None.

## File Structure

```
src/lib/components/
  Drawer.svelte                    # the component
  Drawer.md                        # this guide
  Drawer.test.ts                   # opening, closing and onClose
  DrawerTestHarness.test.svelte    # helper for that test
tests/drawer.spec.ts               # focus, edges, sliding and themes in a real browser
src/routes/drawer/+page.svelte     # the demo
```
