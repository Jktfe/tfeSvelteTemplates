# Typewriter — Technical Logic Explainer

## What Does It Do? (Plain English)

Typewriter types a phrase one letter at a time, waits, rubs it out, and types the next one. It starts when it scrolls into view, and stops on the last phrase.

It suits the end of a heading, such as "Today I will…", with a few short endings.

**Put the phrase that matters most last.** That's where it stops, and it's the only phrase some people will see, so it should make sense by itself.

## How It Works (Pseudo-Code)

```
put every phrase on the page, all in the same place
show only the last one

when it scrolls into view:
  for each phrase:
    show one more letter, wait a moment, and repeat
    pause
    if it's the last phrase: stop
    hide one letter, wait half as long, and repeat
```

## The Core Concept: Typing Without Moving the Page

Adding letters to a page makes it jump. Lines wrap, headings grow, and everything below moves.

So nothing is ever added. Every phrase is on the page from the start, all in the same grid cell, so there's always room for the longest. Each one has two parts:

```html
<span class="phrase">
	<span class="cursor">tidy my d</span><span class="untyped">esk.</span>
</span>
```

The second part is see-through. Typing a letter moves it from the second part to the first. Because the whole word is already there, a long word never starts on one line and hops to the next.

The cursor floats beside the text for the same reason. If it took up any room, it could push the last word onto a new line.

## Waiting in a Loop

The script reads like the description above, because it can simply wait between letters:

```ts
const wait = (time: number) => new Promise((done) => (timer = setTimeout(done, time)));

typing = { line, letters };
await wait(typeSpeed * (0.5 + Math.random()));
```

The random part makes some letters quicker and some slower, as they are when a person types.

To stop, it clears the timer. The promise then never finishes, so the loop never takes another step.

## Letting People Stop It

Words that keep changing are hard to read, and hard to read next to. If yours take more than five seconds, or you've set `loop`, give people a way to stop them:

```svelte
<script lang="ts">
	import Typewriter from '#lib/components/Typewriter.svelte';
	let paused = $state(false);
</script>

<h1>Today I will <Typewriter phrases={['work.', 'rest.']} loop {paused} /></h1>
<button type="button" onclick={() => (paused = !paused)}>{paused ? 'Start' : 'Stop'} typing</button>
```

## State Flow Diagram

```
 empty, off screen
        │ scrolls into view
        ▼
 ┌─► typing ──► pause ──► was it the last phrase? ── yes ──► resting
 │                            │ no, or loop is on
 └─────── rubbing out ◄───────┘

 Scrolling away empties it, ready to play again.
 Setting paused goes straight to resting.
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `phrases` | `string[]` | — | What to type, in order. It stops on the last one, so make that the one that matters. |
| `typeSpeed` | `number` | `80` | Roughly how long each letter takes, in milliseconds. Rubbing out is twice as fast. |
| `pauseDuration` | `number` | `1500` | How long each phrase stays before it's rubbed out, in milliseconds. |
| `loop` | `boolean` | `false` | Start again after the last phrase, instead of stopping. |
| `paused` | `boolean` | `false` | Stop typing and show the last phrase. Set it back to `false` to start again. |

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| Someone prefers less motion | They only see the last phrase, and it stays still. |
| JavaScript is turned off | The last phrase is there from the start. |
| The script is slow, or never loads | The space stays empty for up to two seconds, and then the last phrase appears. If the script arrives after that, it leaves the words alone until they've been scrolled away. |
| The browser is too old to know if scripts are on | The last phrase shows straight away, and the first typing is skipped if it's already on screen. |
| Someone uses a screen reader | They hear all the phrases, one after another, as ordinary text. |
| A phrase has emoji in it | Each one is typed whole. Browsers from before 2024 may build a few of them up in pieces. |
| Someone selects and copies it | They get only the words they can see. |
| The words read from right to left | Set `dir="rtl"` on the heading, or the cursor sits at the wrong end. Arabic letters stay joined in the one phrase we tried. Other joined-up scripts are untested. |
| It leaves the screen | It stops, and plays from the beginning when it comes back. |
| The phrases change while it's typing | It starts again with the new ones. |
| The speeds change while it's typing | It carries on at the new speed. |
| `loop` is turned on after it has finished | It starts again. |
| Someone prints the page before scrolling down to it | The space is empty. |
| `loop` is turned off while it's typing | It carries on to the last phrase, and stops there. |
| One phrase is much longer than the rest | The space stays that big for all of them. Try to keep them a similar length. |
| It's in the middle of a sentence | It works, but short phrases leave a gap after them. It looks best at the end. |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| It went round for ever unless you set `loop={false}` | It stops unless you set `loop` |
| `deleteSpeed` | Gone. Rubbing out is always twice as fast as typing. |
| `startDelay` | Gone. It waits until it's on screen. |
| `showCursor`, `cursorChar` | Gone. The cursor is a line, and it goes away when the typing stops. |
| `class` | Gone. Put it inside an element of your own, and style that. |

## Dependencies

None beyond Svelte 5. The component works with or without Tailwind.

## File Structure

```
src/lib/components/Typewriter.svelte              # the component
src/lib/components/Typewriter.md                  # this guide
src/lib/components/Typewriter.test.ts             # tests for how it rests
src/lib/components/Typewriter.behaviour.test.ts   # tests for the typing
tests/typewriter.spec.ts                          # tests in real browsers
src/routes/typewriter/+page.svelte                # the demo page
```
