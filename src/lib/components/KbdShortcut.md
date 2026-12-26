# KbdShortcut

## What Does It Do? (Plain English)

It draws a keyboard shortcut, with the right keys for whoever's looking. `Cmd K` is ⌘ K on a Mac, and Ctrl + K everywhere else.

**Which one do you need?**

- **KbdShortcut:** the shortcut is different on a Mac, or you want it to look like keys.
- **A plain `<kbd>`:** one key that's the same for everybody, such as `<kbd>Esc</kbd>`.

**It only draws the keys.** Your own code still has to listen for them. CommandK does both for ⌘K.

**Think of it like:** the picture on a flat-pack leaflet. It shows you which screw, but you still have to turn it.

## How It Works (Pseudo-Code)

```
split the text at its spaces: "Cmd Shift P" is three keys
look each one up: Cmd is ⌘ on a Mac, and Ctrl elsewhere
if it isn't in the list, draw it just as it was typed

if we don't know which computer it is yet:
  keep the space, but show nothing
  in the browser: find out, then show the right keys
  if the JavaScript never comes: show a guess after a second
```

## Cmd and Ctrl Are Different Keys on a Mac

- **`Cmd`** is the one most people want: ⌘ on a Mac, and Ctrl everywhere else.
- **`Ctrl`** is always the key that says Control. On a Mac that's ⌃, which few shortcuts use.

These names are swapped for you, in capitals or not: `Cmd`, `Ctrl`, `Alt`, `Shift`, `Enter`, `Backspace`, `Tab`, `Up`, `Down`, `Left` and `Right`. Anything else is drawn as you typed it, such as `K`, `Esc`, `F4` or `Win`.

## Why It Waits a Moment

The server draws the page before it reaches anybody's computer. If it guessed, half the world would see the wrong keys, and then watch them change. So the keys keep their space and stay blank until we know. Nothing's read out early either.

**The space is as wide as the Ctrl keys.** So nothing moves on Windows. On a Mac, ⌘ is narrower than Ctrl, so words that come after it move along: about 24 pixels for `Cmd K`, and 54 for `Cmd Shift P`.

**To stop the movement,** give it a space of its own, wide enough for the Ctrl keys. That works on every site, even without a server.

**To get rid of the wait as well,** tell it which computer it is. The browser says so when it asks for the page:

```ts
// src/routes/+layout.server.ts
export const load = ({ request }) => ({
	mac: /Mac|iPhone|iPad/.test(request.headers.get('user-agent') ?? '')
});
```

```svelte
<!-- any page -->
<script lang="ts">
	import KbdShortcut from '#lib/components/KbdShortcut.svelte';

	let { data } = $props();
</script>

<KbdShortcut keys="Cmd K" mac={data.mac} />
```

**Don't do this if the page is saved and given to everybody,** by `prerender` or a cache. The first visitor's computer would decide for all the others.

## On a Button

Screen readers get words: "Command K", or "Control K". If the button does the same thing as the shortcut, tell them that too, with `aria-keyshortcuts`:

```svelte
<script lang="ts">
	import KbdShortcut from '#lib/components/KbdShortcut.svelte';
</script>

<button aria-keyshortcuts="Meta+K Control+K">Search <KbdShortcut keys="Cmd K" /></button>
```

`Meta` is what browsers call ⌘. If the button has an `aria-label`, that's read out instead of what's inside it.

## Colours and Size

There's nothing to set. It takes its colour and size from the words around it, so it works in light, in dark, in a heading and on a coloured button.

## Coming From the Old Version

| Before | Now |
|---|---|
| `keys={['Cmd', 'Shift', 'P']}` | `keys="Cmd Shift P"` |
| `Cmd` drew "Win" on Windows | It draws "Ctrl". **The old one was wrong:** the Windows key does something else on their computer |
| `Cmd`, when you did mean the Windows key | `Win` |
| `keys={['G', 'S']} separator=" → "` | `keys="G then S"` |
| `Command`, `Meta`, `Control`, `Option`, `Return`, `Escape` | `Cmd`, `Cmd`, `Ctrl`, `Alt`, `Enter`, `Esc` |
| `Delete` drew ⌫ on a Mac | It says "Delete". For ⌫, use `Backspace` |
| `size` | The size of the words around it |
| `ariaLabel`, `class` | Gone |
| `--kbd-fg`, `--kbd-border` and the other colours | The colour of the words around it |

## State Flow Diagram

```
        you said which computer (mac)
 start ──────────────────────────────────► the right keys
   │                                             ▲
   │ you didn't                                  │ the browser tells us
   ▼                                             │
 blank, but keeping its space ───────────────────┤
   │                                             │
   │ a second goes by                            │
   ▼                                             │
 a guess: Ctrl ──────────────────────────────────┘
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `keys` | `string` | — | The keys, with spaces between them: `"Cmd Shift P"`. Put `then` between keys that are pressed one after the other. |
| `mac` | `boolean` | finds out | Which computer it's for, if you know already. |

## Edge Cases

| Situation | What happens |
|---|---|
| A typing mistake, such as `Cdm K` | It draws "Cdm". |
| `Ctrl Cmd F`, which only Macs have | Everybody else sees Ctrl twice. Set `mac`, and say it's for Macs. |
| An iPad or an iPhone | It counts as a Mac. People do use keyboards with them. |
| A page written from right to left | The keys stay in the order you press them. |
| More keys than fit on the line | They wrap. |
| No JavaScript | It guesses Ctrl, after a second. |
| A slow phone | It may show Ctrl for a moment, then ⌘ if it turns out to be a Mac. |
| Your page's CSS cuts every animation short | It still waits its second. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/KbdShortcut.svelte     the component
src/lib/components/KbdShortcut.md         this guide
src/lib/components/KbdShortcut.test.ts    quick tests
src/routes/kbdshortcut/+page.svelte       the demo
tests/kbdshortcut.spec.ts                 tests in real browsers
```
