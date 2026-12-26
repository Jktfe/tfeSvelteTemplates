# MorphingDialog

## What Does It Do? (Plain English)

You press something, and it grows into a dialog. You close it, and it shrinks back to where it came from.

**Which one do you need?**

- **MorphingDialog:** somebody presses a thing to see more of that same thing. The movement says "this is the one you pressed".
- **A plain `<dialog>`:** a question or a form that didn't come from anywhere in particular.
- **Drawer:** a menu or some settings, sliding in from the edge.
- **ExpandingCard:** more words in the same place, with no need to cover the page.
- **Lightbox:** pictures to look through, one after another.

**Think of it like:** knocking on a door. The door opens, you have a look inside, and when it shuts you're still standing on the same street.

## How It Works (Pseudo-Code)

```
when somebody presses the button:
  if the browser can't do the movement, or they've asked for less of it:
    open the dialog
  otherwise:
    name the button, and let the browser take a picture
    open the dialog, and move the name to it
    the browser takes another picture, and turns one into the other

closing does the same, the other way round
```

## The Browser Does Most of It

It's a real `<dialog>`. The browser moves the keyboard into it, keeps it off the page behind, closes it with Esc, and puts the keyboard back afterwards.

The browser draws the movement too, with something called a view transition. It takes a picture before and after, and pairs up whatever has the same name in both. So only the button and the dialog that are moving ever have a name.

## Before the JavaScript Arrives

The button you make gets `command="show-modal"`, which tells newer browsers to open the dialog by themselves. So it works straight away, without the movement. Once our JavaScript is here, it takes over and adds that.

For this to work, what's inside the dialog is always on the page, just hidden. Two things follow from that:

- **What people type is still there** if they close it by mistake.
- **A video carries on playing,** so stop it when the dialog closes:

```svelte
<script lang="ts">
	import MorphingDialog from '#lib/components/MorphingDialog.svelte';

	let open = $state(false);
	let film: HTMLVideoElement;

	$effect(() => {
		if (!open) film.pause();
	});
</script>

<MorphingDialog label="The goose film" bind:open>
	{#snippet trigger(props)}
		<button type="button" {...props}>Watch the film</button>
	{/snippet}

	<video bind:this={film} src="/goose.mp4" controls></video>
</MorphingDialog>
```

If something is heavy, put `{#if open}` round it, and it's only there while the dialog is open. It then has to wait for the JavaScript.

## If They Close It Half Way Through

Esc, the × and a press outside always close it, so nobody gets locked in. What they've typed is still there, so there's no need to ask if they're sure. Just tell them:

```svelte
<script lang="ts">
	import MorphingDialog from '#lib/components/MorphingDialog.svelte';

	let open = $state(false);
	let letter = $state('');
</script>

<MorphingDialog label="Write to the goose" bind:open>
	{#snippet trigger(props)}
		<button type="button" {...props}>Write a letter</button>
	{/snippet}

	<textarea bind:value={letter} aria-label="Your letter"></textarea>
</MorphingDialog>

<p role="status">{letter && !open ? 'Your letter’s still in there. You haven’t sent it yet.' : ''}</p>
```

## A Row of Cards That Open

Put several in a list, and let the browser scroll it. This is all it takes to have cards that people can flick through, then press to read more:

```svelte
<script lang="ts">
	import MorphingDialog from '#lib/components/MorphingDialog.svelte';

	const things = [
		{ icon: '🧦', title: 'One sock', story: 'Last seen going into a washing machine.' },
		{ icon: '🔑', title: 'A key', story: 'We’ve tried every door in the building.' },
		{ icon: '🥄', title: 'The good spoon', story: 'Every house has one.' }
	];

	// Safari can leave a card half hidden when someone reaches it with Tab.
	function showAll(event: KeyboardEvent & { currentTarget: HTMLElement }) {
		if (event.key === 'Tab') event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	}
</script>

<ul role="list">
	{#each things as { icon, title, story } (title)}
		<li>
			<MorphingDialog label={title}>
				{#snippet trigger(props)}
					<button type="button" onkeyup={showAll} {...props}>{icon} {title}</button>
				{/snippet}
				<h2>{title}</h2>
				<p>{story}</p>
			</MorphingDialog>
		</li>
	{/each}
</ul>

<style>
	ul {
		display: flex;
		gap: 1rem;
		margin: 0;
		padding: 0.5rem;
		overflow-x: auto;
		overscroll-behavior-x: contain; /* Swiping past the end shouldn't go Back a page. */
		scroll-snap-type: x proximity; /* Stops neatly on a card. */
		scroll-padding: 0.5rem;
		list-style: none;
	}
	li {
		flex: none;
		scroll-snap-align: start;
	}
	button {
		width: min(12rem, 80vw); /* So a card still fits when the text is large. */
		height: 14rem;
		border: 1px solid;
		border-radius: 0.75rem;
	}
</style>
```

If the row moves while a card is open, the dialog shrinks back to wherever that card is now. We don't have to do anything for that: the browser looks for the card at the moment it closes.

### Coming From the Old MomentumSlider

MomentumSlider doesn't open its cards any more. For that, use this.

| The old MomentumSlider | Here |
| --- | --- |
| Dragging, flicking and stopping on a card, by hand and with GSAP | The browser scrolls the row. |
| `items` | Your own list, and your own cards. |
| `cardWidth`, `cardGap` | `width` on the button, and `gap` on the list. |
| `onSelect`, `initialIndex`, the "1 / 5" underneath | Not here. The row scrolls like any other. |
| `onExpand` | `bind:open` on the dialog. |
| Cards that tilt away at the sides | Not here. |
| Dragging the row with a mouse | Not here. A mouse wheel with Shift, a trackpad or the scrollbar moves it. |

## Colours and Size

It follows the page's light or dark theme. Set `--dialog-width` on something around it to change the width: `--dialog-width: 26rem`. It always leaves a gap at the edges of the screen.

The speed, the corners and the colours are near the bottom of the file, and the file's yours now.

**If the page jumps sideways as it opens,** that's the scrollbar going away. Put `scrollbar-gutter: stable` on `html` in your own CSS, and the space stays.

## Coming From the Old Version

| Before | Now |
|---|---|
| `ariaLabel`, `ariaLabelledBy` | `label`, which is required |
| `dialogWidth="420px"` | `--dialog-width: 420px` on something around it |
| `duration`, `easing`, `overlayColor`, `overlayBlur`, `dialogHeight`, `borderRadius` | Change them in the file |
| `closeOnEscape`, `closeOnOverlay` | Gone. See "If They Close It Half Way Through" |
| `class` | Put a `<div>` with your class inside |
| What's inside was removed when it closed | It's always there. See "Before the JavaScript Arrives" |
| A box around your button | Gone, so a card can be as wide as you like |

## State Flow Diagram

```
          press the button, or open = true
 closed ───────────────────────────────────► open
   ▲           (the button grows)              │
   └───────────────────────────────────────────┘
      ×, Esc, a press outside, or open = false
             (the dialog shrinks)
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` | — | What screen readers call the dialog. |
| `trigger` | `Snippet` | — | What people press. Put the props it's given onto a `<button>`. |
| `children` | `Snippet` | — | What's in the dialog. |
| `open` | `boolean` | `false` | Opens and closes it from your own code, with `bind:open`. |

## Edge Cases

| Situation | What happens |
|---|---|
| A browser that can't do the movement | It opens and closes at once. |
| Less motion | The same. |
| Closed again before it's finished opening | The browser drops the first movement and starts the next. |
| A long read | The dialog scrolls, and the × stays in the corner. |
| Selecting some words and letting go outside | It stays open. |
| One inside another | It works. Esc closes the top one first. |
| Somebody holds Enter down | It opens once, or closes once. |
| Your button has an `onclick` of its own | Put it after `{...props}`, and call `props.onclick(event)` in it too. |
| It's inside a `<p>` | HTML doesn't allow a dialog in there. Use a `<div>`. |
| High-contrast mode | It has a line round it. |
| No JavaScript | It opens in newer browsers, without the movement. In older ones the button does nothing. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/MorphingDialog.svelte                    the component
src/lib/components/MorphingDialog.md                        this guide
src/lib/components/MorphingDialog.test.ts                   quick tests
src/lib/components/MorphingDialogTestHarness.test.svelte    a small page for those tests
src/routes/morphingdialog/+page.svelte                      the demo
tests/morphingdialog.spec.ts                                tests in real browsers
```
