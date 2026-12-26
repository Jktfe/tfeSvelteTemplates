# OneByOne

## What Does It Do? (Plain English)

Wrap it round a few things at the top of a page: a title, a sentence, a button. When the page opens, they rise and come into focus one after another, so people read them in the order you meant.

**OneByOne or ScrollReveal?** OneByOne runs by itself, once, as soon as the page opens. ScrollReveal follows your scrolling, so it's the one for things further down. If you use OneByOne down there, it will have finished before anybody arrives.

## How It Works (Pseudo-Code)

```text
for each thing directly inside:
  wait = delay + gap × how many come before it
  until then, stay hidden
  then rise, sharpen and fade in
  when finished, leave it exactly as you styled it
```

## The Core Concept: The Same Animation, a Little Later

Every child has the same animation. Only the wait is different. CSS can pick out the first child, the second and so on with `:nth-child()`, so it can give each one its turn without any JavaScript.

That also means it starts with the very first thing the browser draws. An animation that waits for JavaScript often shows the words, hides them, and then brings them in.

## Changing How It Moves

Things rise by `1.5rem`. To bring them in from somewhere else, set `--one-by-one-from` on anything round it. The first number is across, and the second is down:

```svelte
<div style="--one-by-one-from: -3rem 0">
	<OneByOne gap={0.3}>
		<h1>From the left</h1>
		<p>So is this.</p>
	</OneByOne>
</div>
```

To play it again, put it in a `{#key}` block and change the key.

## State Flow Diagram

```text
page opens → waiting its turn → rising into focus → finished, and left alone

less motion, or on paper → finished from the start
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | — (required) | The things to bring in. |
| `gap` | `number` | `0.18` | Seconds between one thing starting and the next. |
| `delay` | `number` | `0` | Seconds to wait before the first. |
| `class` | `string` | — | Classes for the box round everything, such as your grid. |

## Edge Cases

- **Everything comes in at once:** there's probably one box round it all. Only the things directly inside OneByOne get their own turn.
- **More than twelve things:** the twelfth and everything after it come in together, so nobody waits too long.
- **Loose words:** text needs a tag round it, such as `<p>`, or it's there from the start.
- **Something inside already has its own animation:** this one replaces it. Put yours on something one level further in.
- **Less motion:** everything is there from the start, and still.

## Dependencies

Svelte 5, and nothing else.

## File Structure

```text
src/lib/components/OneByOne.svelte    the component
src/lib/components/OneByOne.md        this guide
src/lib/components/OneByOne.test.ts   unit tests
src/routes/onebyone/+page.svelte      the demo
tests/onebyone.spec.ts                browser tests
```
