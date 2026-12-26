# ToastNotification

## What Does It Do? (Plain English)

Something just happened, and a small message in the corner says so. "Saved." Then it leaves.

**Which one do you need?**

- **ToastNotification:** something just happened, and people can carry on with what they were doing.
- **AlertBanner:** it matters on this page, so it stays there.
- **A plain `<dialog>`:** they have to answer before they go on.

**Think of it like:** somebody putting their head round the door. They say one thing and go away, unless you look up.

## How It Works (Pseudo-Code)

```
toast('Saved'):
  on the server: do nothing
  otherwise: add it to the list

when the list changes:
  if a dialog is open, move into it
  show 2 that wait to be closed (errors first, then the newest), and the 2 oldest that leave by themselves

for each message that leaves by itself:
  start a 5 second timer when it's seen
  stop the timer while somebody's reading, or looking at another tab
  when they've finished, leave at least 2 seconds
  when it rings, take the message away
```

## Put It in Your Layout, Once

Then any page can send a message, without passing anything around:

```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
	import ToastNotification from '#lib/components/ToastNotification.svelte';

	let { children } = $props();
</script>

{@render children()}
<ToastNotification />
```

```svelte
<!-- any other file -->
<script lang="ts">
	import { toast } from '#lib/components/ToastNotification.svelte';
</script>

<button onclick={() => toast('Saved', { kind: 'success' })}>Save</button>
```

If you put it on the page twice, every message is shown twice.

`toast` gives you back a function that takes the message away. That's handy for something slow:

```ts
const done = toast('Sending your letter…', { seconds: 0 });
await send(letter);
done();
toast('Sent', { kind: 'success' });
```

## Which Ones Leave by Themselves?

- **Most go after 5 seconds.** A long message gets longer: a second for every 12 letters.
- **The time stops** while a mouse or the keyboard is on any message, and while people are looking at another tab. Afterwards there are always at least 2 seconds left.
- **Errors stay until they're closed.** An error that leaves by itself is one nobody can read out to the help desk.
- **Anything with a button stays too,** or people have to race it.

`seconds` changes that for one message.

When there are lots, two that wait for you and two that leave by themselves are shown at once. The rest of the first kind fold into "and 3 more", and errors are the last to be folded. The rest of the second kind queue, and their time starts when they're seen. So three errors can't keep "Saved" off the screen.

## It Moves Into Your Dialogs

**A component of ours wouldn't normally touch yours. This one has to.** An open `<dialog>` covers the page and switches off everything outside it. A message out there couldn't be seen, pressed or read out. Putting it on top with a popover isn't enough: people can see it, but they can't press "Undo".

So while a dialog is open, the messages move inside it. When it shuts, or your page removes it, they move back out. They stay in the same corner of the screen all along.

Pressing a message doesn't count as pressing your dialog, so it won't shut one that closes when people press outside it.

If your dialog's CSS says something like `dialog > div`, it'll reach them too. A class of your own avoids that.

This is for dialogs opened with `showModal()`, which is what Drawer and MorphingDialog use. A dialog made from `<div>`s doesn't switch anything off, so the messages stay where they are, on top.

## Colours and Size

It follows the page's light or dark theme. Set `--toast-gap` on `html` to change the space at the edge of the screen: `--toast-gap: 2rem`. The colours are near the bottom of the file, and the file's yours now.

"Close", "Messages" and "and 3 more" are in the file too, if your site isn't in English.

## Coming From the Old Version

| Before | Now |
|---|---|
| `toast.svelte.ts` next to the component | Gone. It's one file |
| `addToast({ message: 'Saved' })` | `toast('Saved')` |
| `severity: 'error'` | `{ kind: 'error' }` |
| `duration: 8000` | `{ seconds: 8 }` |
| `dismissToast(id)`, `id` | Call the function that `toast()` gives you back |
| `dismissible: false` | Gone. Every message can be closed |
| `maxVisible` | Gone. See "Which Ones Leave by Themselves?" |
| `offsetX`, `offsetY` | `--toast-gap` |
| `class` | Change the CSS in the file |
| Escape closed the newest message | Gone. It closed people's dialogs at the same time |
| Errors, and messages with a button, left after 5 seconds | They stay until they're closed |

## State Flow Diagram

```
             room for it              time's up, ×, its button, or your code
 waiting ───────────────► on screen ───────────────────────────────────────► gone
                           │     ▲
        somebody's reading │     │ they've finished
                           ▼     │
                       time stands still
```

## Props Reference

### `<ToastNotification />`

| Prop | Type | Default | What it does |
|---|---|---|---|
| `position` | `'top-right' \| 'top-left' \| 'bottom-right' \| 'bottom-left'` | `'top-right'` | Which corner they go in. |

### `toast(message, options)`

| Option | Type | Default | What it does |
|---|---|---|---|
| `kind` | `'info' \| 'success' \| 'warning' \| 'error'` | `'info'` | Its colour and icon. An error also interrupts a screen reader. |
| `action` | `{ label: string; onclick: () => void }` | — | A button, such as Undo. Pressing it closes the message too. |
| `seconds` | `number` | `5`, or more for a long message | How long it stays. `0` means until somebody closes it, and so do errors and anything with a button. |

## Edge Cases

| Situation | What happens |
|---|---|
| You send one while the server builds the page | Nothing. Everybody shares one server, so they'd all see it. Send it from a click, an `$effect` or `onMount`. |
| You send one before the component is on the page | It's shown once the component arrives. |
| Somebody closes one with the keyboard | The keyboard goes to the next message, or back to where they were. |
| Somebody holds Enter down on × | It closes one message, not all of them. |
| Two errors are showing, and you send one with an Undo button | It's folded into "and 1 more", as errors come first. |
| You send the same message ten times | It's shown ten times, two at a time. Send it once if you can. |
| Somebody opens a menu in the same corner | The menu can cover a message. Errors, and anything with a button, will still be there afterwards. |
| Less motion | They come and go without moving. |
| Your page's CSS cuts every animation short | They still stay for their full time. |
| A very long message | It wraps. If they don't fit on the screen, they scroll. |
| High-contrast mode | Each one has a line round it. |
| A browser without popovers | They're still in the corner, but they can't go on top of a dialog. |

## Dependencies

None beyond Svelte 5.29, which has attachments.

## File Structure

```
src/lib/components/ToastNotification.svelte     the component, and toast()
src/lib/components/ToastNotification.md         this guide
src/lib/components/ToastNotification.test.ts    quick tests
src/routes/toastnotification/+page.svelte       the demo
tests/toastnotification.spec.ts                 tests in real browsers
```
