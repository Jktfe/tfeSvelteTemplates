# ProgressBar

## What Does It Do? (Plain English)

It shows how much of something is done: a name, a number, and a bar that fills up.

**Which one do you need?**

- **ProgressBar:** something is being done, and you know how much is left. An upload, say.
- **Spinner:** you've no idea how long it'll be.
- **Stepper:** the stages have names, and people do them one at a time.
- **ScrollProgressBar:** how far down the page somebody has read.
- **The browser's own `<meter>`:** how full something is, such as a disk. It isn't going anywhere, so it isn't progress.

**Think of it like:** the picture of a plane on the screen in front of your seat. It doesn't get you there any sooner, but you'd miss it.

## How It Works (Pseudo-Code)

```
work out how much is done, from 0 to 1

if we know:
  write the number, in your words or as a percentage
  fill that much of the bar
if we don't:
  leave the number out
  let a short piece drift from side to side
```

## The Bar Is the Browser's Own

Every browser has a `<progress>`, and screen readers already know what it is. They all draw it differently, so we hide the browser's drawing and give the bar a background instead. The full part is a picture of one flat colour, made as wide as we've got. When the number changes, that picture slides to its new width.

The name is a real `<label>`, and screen readers are given your words, such as "7 of 12 pieces", along with the bar.

## When You Don't Know Yet

Use `value={null}`. The name stays, the number goes, and the bar drifts. It's common at the start of an upload, before the browser knows how big the file is:

```svelte
<script lang="ts">
	import ProgressBar from '#lib/components/ProgressBar.svelte';

	let sent = $state<number | null>(null);
	let size = $state(0);
	let arrived = $state(false);

	function send(file: File) {
		const request = new XMLHttpRequest();
		request.upload.onprogress = (event) => {
			sent = event.loaded;
			size = event.total; // This is 0 if the browser can't tell, and then the bar drifts.
		};
		request.onload = () => (arrived = request.status === 200);
		request.open('POST', '/upload');
		request.send(file);
	}
</script>

<ProgressBar label="Sending your photo" value={sent} max={size} />
```

## Saying It's Finished

Only your page knows what "finished" means, so that's yours to say. Put it in something with `role="status"`, and screen readers will read it out. It has to be on the page before the words arrive. For the upload above, that's when the server answers, not when the bar is full:

```svelte
<ProgressBar label="Sending your photo" value={sent} max={size} />
<p role="status">{arrived ? 'Your photo’s arrived.' : ''}</p>
```

## Colours and Size

Set `--progress-colour` on the bar's parent, or anything further out. The usual colour shows up on light pages and dark ones, so if you change it, look at both. The words are the same colour as the words around them.

To make it bigger, set `font-size`. The bar grows with the words.

## Coming From the Old Version

| Before | Now |
|---|---|
| `ariaLabel="Upload"` | `label="Upload"`. Everybody can see it, not only screen readers |
| `showValue` | Gone. The name and number always show |
| `size` | Set `font-size` around it |
| `variant` | Set `--progress-colour` around it. It no longer turns green at 100% |
| `class` | Put it in a `<div>` with your class |
| `value` could be left out | It's required. Use `null` if you don't know yet |
| The `--pb-` colours | Gone. Change them in the file, as it's yours now |

## State Flow Diagram

```
               you find out
   drifting ───────────────► filling ──► full
 (value={null}) ◄─────────── (any number)
               you lose track    ▲ │
                                 └─┘ up or down
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` | — | What they're waiting for. |
| `value` | `number \| null` | — | How far it's got, or `null` if you don't know yet. |
| `max` | `number` | `100` | What it's counting up to. |
| `format` | `(value, max) => string` | a percentage | Your own words for the number, such as "7 of 12 pieces". |

## Edge Cases

| Situation | What happens |
|---|---|
| It's 99.6% done | It says 99%. It only says 100% when everything's done. |
| It's 0.3% done | It says 1%, so nobody thinks it's stuck. |
| `value` is more than `max` | The bar stops at full, and the words say 12 of 12, not 13. |
| `value` is less than 0 | It stays at 0. |
| `value` isn't a number, or `max` is 0 | It drifts, as we can't tell. |
| The number goes down | So does the bar. It happens, as anybody with a flat-pack wardrobe knows. |
| A long name or number | It wraps, and the number goes underneath if there's no room beside it. |
| The page reads right to left | The bar fills from the right. A few older browsers still fill it from the left. |
| Less motion | It jumps to each new width. If we don't know how far it's got, the bar is striped and stands still. |
| High-contrast mode | It uses the colours they've picked, with a line round it. |
| Printing | The full part prints too. |
| No JavaScript | It shows the number it was sent with. |

There's a rule in there for Firefox, which has its own name for the filled part. We haven't seen it in Firefox yet, or in real Safari.

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/ProgressBar.svelte    the component
src/lib/components/ProgressBar.md        this guide
src/lib/components/ProgressBar.test.ts   quick tests
src/routes/progressbar/+page.svelte      the demo
tests/progressbar.spec.ts                tests in real browsers
```
