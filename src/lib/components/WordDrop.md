# WordDrop

## What Does It Do? (Plain English)

Your headline's words drop into place, one after another, as if somebody had knocked them off a shelf. It happens once, when the page opens.

It isn't a heading itself. Put it inside your own, and it takes that heading's font, size and colour:

```svelte
<h1><WordDrop text="Mind the step" /></h1>
```

## How It Works (Pseudo-Code)

```
split the text into words (or letters)

give every piece the same animation:
    start above its place, leaning and see-through
    land

make each piece wait a little longer than the one before
```

## CSS Animation Strategy

The animation only says where a piece starts from. It ends in its ordinary place, so without the animation the words are simply there:

```css
@keyframes drop {
	from { opacity: 0; translate: 0 -0.9em; rotate: -14deg; }
}
```

It starts as soon as the page is drawn. It doesn't wait for a script, so the words never show, vanish and come back.

## Long Headlines Don't Take Longer

Pieces set off 0.11 seconds apart. That's lovely for four words and dreadful for sixty, so they share out 0.9 seconds between them if that's quicker:

```css
--gap: min(0.11s, 0.9s / var(--count));
```

Every headline is finished within about 1.6 seconds, however long it is.

## Coming From GsapSplitTextHero

| GsapSplitTextHero | Here |
| --- | --- |
| `headline` | `text` |
| `eyebrow`, `copy`, `theme`, `class` | Gone. Write your own section round it. |
| `initialMode="words"` | What it does anyway. |
| `initialMode="chars"` | `letters` |
| `initialMode="lines"` | Gone. CSS can't tell where lines break. |
| The "Characters", "Words" and "Lines" buttons | Gone. |
| GSAP and `gsapMotion.ts` | Not needed. |

## State Flow Diagram

```
 page opens ──► words drop ──► they stay put
                    ▲               │
                    └─ text changes ┘

 less motion: they're just there
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` | — | The words to drop. If they change, the new ones drop in too. |
| `letters` | `boolean` | `false` | Drops them letter by letter. |
| `delay` | `number` | `0` | How long to wait before the first one, in milliseconds. |

To drop the same words again, put it in a `{#key}` block and change the key.

## Edge Cases

| Situation | What happens |
| --- | --- |
| The text changes | All the new words drop in, even ones that were there before. |
| Somebody uses a screen reader | They hear the plain words, not letter by letter. |
| Somebody copies the headline | They get the words once, with their spaces. |
| A line wraps | Words stay whole. Only a word that's wider than the whole line is split. |
| Letters are tall or hang down, such as Ö and g | Nothing is cut off, unless your own section hides what sticks out. |
| There's emoji | Each one stays whole. |
| The words are Arabic, or another joined-up script | Don't use `letters`, as it separates them. Whole words are fine. |
| The language reads right to left | The words come in the right order, on any page. The exception is a run of several English words inside a Hebrew or Arabic headline: those come out in reverse. |
| It's inside an underlined link | The underline falls with the words. |
| Your heading has gradient letters (`background-clip: text`) | Use a plain colour. In Safari, the words would disappear. |
| Someone has asked for less motion | The words are simply there. |
| JavaScript is off | It works. |

## Dependencies

None.

## File Structure

```
src/lib/components/WordDrop.svelte     the component
src/lib/components/WordDrop.md         this guide
src/lib/components/WordDrop.test.ts    checks how words and letters are split
tests/worddrop.spec.ts                 checks it in real browsers
```
