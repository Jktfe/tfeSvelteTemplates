# PinInput

## What Does It Do? (Plain English)

It's for typing in a code from a text message, an email or an app. It looks like a row of squares, so people can see how many digits are left. Underneath, it's one ordinary text box.

**Think of it like:** the squares on a paper form. They show you where to write, but you're still writing on one piece of paper.

## How It Works (Pseudo-Code)

```
draw a row of empty squares
put one see-through text box on top, with wide gaps between its letters

when the text changes:
  take out any spaces and dashes
  does it fit?  keep it
  if not:       put back what was there before
  if that finishes the code: run onComplete

when somebody pastes:
  a whole code?   it replaces whatever is there
  not a code?     change nothing, and say why
```

## Why It's Only One Box

Six real boxes look the same, but then you have to write all the typing yourself: moving on, moving back, pasting across, rubbing out in the middle. A phone may also put the whole code in the first box, where only one digit fits.

With one box, the browser does all that. A screen reader hears one box with one name, and Tab goes past it in one press.

## Keeping the Digits in Their Squares

Every character in a fixed-width font is the same width, which CSS calls `1ch`. So the gap between letters is one square, plus the space between squares, less `1ch`:

```css
letter-spacing: calc(var(--each) - 1ch);
```

Each digit then lands in the middle of its own square, whatever size the squares are.

## Codes From a Text Message

`autocomplete="one-time-code"` is what lets a phone offer the code above its keyboard. It's already set, and so is the number keyboard. With `letters`, people get the ordinary keyboard, with no auto-correct.

## When the Code Is Wrong

Put the reason in `error`. It appears under the squares, and screen readers say it. The code stays where it is, so people can compare it with the message and change one digit.

```svelte
<script lang="ts">
  import PinInput from '#lib/components/PinInput.svelte';

  let code = $state('');
  let error = $state('');

  async function check(code: string) {
    const { ok } = await fetch('/api/check-code', { method: 'POST', body: code });
    error = ok ? '' : 'That isn’t the code we sent.';
  }
</script>

<PinInput bind:value={code} label="The code we sent you" {error} onComplete={check} />
```

`onComplete` runs again when they change a digit, or paste the same code a second time. Always check the code on your server, and limit how many tries somebody gets.

## Colours

It follows the page's light or dark theme. The words, digits and squares are all one colour, so there's one thing to set. On a purple page, for example, put `--pin-ink: white` on something around it.

## Coming From the Old Version

| Before | Now |
|---|---|
| `length` was 4 if you left it out | It's 6, as most codes are |
| `ariaLabel` | `label`, which everybody can see |
| `type="alphanumeric"` | `letters` |
| `autoFocus` | `autofocus`, which goes straight to the text box |
| `size` | Gone. The squares shrink to fit a narrow space |
| `mask` | Gone. For a secret PIN, use `<input type="password" inputmode="numeric">` |
| `--pin-accent` and the other colours | `--pin-ink` |
| `class` | Goes to the text box now. Style something around it instead |

## State Flow Diagram

```
 empty ── type or paste ──► part of a code ── the last character ──► finished: onComplete runs
                                 ▲                                       │
                                 └────────── rub one out ────────────────┘
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` | — | What to type. Everybody sees it. |
| `value` | `string` | `''` | The code so far. Use `bind:value`. |
| `length` | `number` | `6` | How many characters are in the code. |
| `letters` | `boolean` | `false` | Set this for codes with letters in them too. |
| `error` | `string` | `''` | What's wrong with the code. |
| `onComplete` | `(code: string) => void` | — | Runs each time somebody finishes a code. |
| anything else | | | Goes to the text box, such as `name`, `required` or `disabled`. |

## Edge Cases

| Situation | What happens |
|---|---|
| Somebody pastes `482 913` or `482-913` | The space or dash goes, and it's `482913`. |
| Somebody pastes the whole message, or too many digits | Nothing changes, and it says "That isn't a code with 6 digits". The message may have other numbers in it, and a wrong guess would be worse. The words are near the end of the script, if you'd like them in another language. |
| They undo after pasting a code with a space in it | Nothing happens, because the space was taken out for them. Undo works after ordinary typing. |
| They type a letter, or one digit too many | It isn't added, and the code stays as it was. |
| They type on a Japanese keyboard | Wide digits (４８２) become ordinary ones. |
| Capital letters matter in your codes | They're kept as they were typed. |
| The text is at 200%, on a very small phone | Six digits fit. Eight letters can be wider than their squares, and the last one may be cut off. |
| `value` is set to something too long | It goes past the squares, but people can still rub it out. |
| It's in a form, and only half filled in | With `required`, the browser asks for the rest. |
| A form is reset | It goes back to the code it started with. |
| The page reads right to left | The squares move to the right, but the code still reads from left to right. |
| Eight characters on a 320px phone | The squares are about 25px wide. It's still one big box to press. |
| High-contrast mode | The squares are borders, so they stay. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/PinInput.svelte     the component
src/lib/components/PinInput.md         this guide
src/lib/components/PinInput.test.ts    quick tests
src/routes/pininput/+page.svelte       the demo
tests/pininput.spec.ts                 tests in real browsers
```
