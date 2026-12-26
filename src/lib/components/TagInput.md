# TagInput

## What Does It Do? (Plain English)

It's a box that turns words into tags. Type "cheese", press Enter, and cheese becomes a little label you can take away again. It's good for ingredients, guests, skills, or anything else that's a list of short things.

**Think of it like:** making a sandwich. Add one filling at a time, or tip in a whole bagful.

- **Enter or a comma** adds what you've typed. So does leaving the box, so nobody loses a half-typed word by pressing Save.
- **Pasting a list** adds every tag in it. Commas or new lines both work.
- **Backspace in an empty box** puts the last tag back in the box, as words you can change.

## How It Works (Pseudo-Code)

```
when somebody types a comma, presses Enter, pastes a list or leaves the box:
  split the words at the commas
  for each one:
    is it there already? are there too many? does check() say no?
      yes: leave it in the box, and say why
      no:  add it to the tags

when somebody presses Backspace in an empty box:
  take the last tag away, and put its words in the box
```

## Saying No, Kindly

`check` gets each new tag, and returns the reason it isn't allowed. Return nothing, and it's fine.

```svelte
<script lang="ts">
	import TagInput from '#lib/components/TagInput.svelte';

	let fillings = $state(['Cheese']);

	function check(filling: string) {
		if (filling === 'Pineapple') return 'We’ve talked about this.';
	}
</script>

<TagInput bind:value={fillings} label="What's in the sandwich?" {check} />
```

The reason shows under the box, and screen readers hear it too. The word stays in the box to be changed, and the reason goes as soon as somebody changes it.

There are two reasons it knows already: a tag that's there twice ("Cheese" and "cheese" count as the same), and too many, if you've set `max`. To change those words, or put them in another language, edit `whyNot` in your copy of the file.

## In a Form

Give it a `name`, and every tag is sent with the rest of the form:

```svelte
<form method="post">
	<TagInput label="Who's coming?" name="guest" />
	<button>Send the invitations</button>
</form>
```

On the server, `data.getAll('guest')` gives you the whole list. Enter adds a tag while there are words in the box, and sends the form when it's empty.

**Always check the list again on the server.** `check` is there to help people, and it's easy to get round.

## Why It Waits for the Click

Pressing Save with a half-typed word should add that word first. The obvious way is to add it as the box loses focus, but that's while the mouse button is still down. If the new tag starts another line, Save moves out from under the mouse, and the press does nothing.

So it waits for the click itself, and adds the word just before Save hears about it.

## Colours

It follows the page's light or dark theme. To use your own colours, set any of these on something around it: `--tag-ink` (words), `--tag-paper` (behind each tag) and `--tag-field` (behind them all).

## Coming From the Old Version

| Before | Now |
|---|---|
| `ariaLabel="Tags"` | `label="Tags"`, and everybody can see it. You have to give one |
| `validate`, which returned `false` for "no" | `check`, which returns the reason. Returning `false` now means it's fine |
| `caseSensitive` | Gone. "JS" and "js" count as the same tag |
| Backspace twice to delete the last tag | Backspace once puts it back in the box |
| `placeholder` said "Add a tag…" by itself | It's empty unless you set it |

## State Flow Diagram

```
             typing
   ┌──────► words in the box ◄───────────────┐
   │             │                           │
   │   Enter, a comma, a list,               │ start changing them
   │     or leaving the box                  │
   │             ▼                           │
   │       is it allowed? ── no ──► words stay, with the reason
   │             │
   │            yes
   │             ▼
   └───────── a tag ──► ✕ takes it away
  Backspace in
  an empty box
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` | — | The question, or the name of the list. Everybody sees it. |
| `value` | `string[]` | `[]` | The tags. Use `bind:value`. |
| `placeholder` | `string` | `''` | Shown in the empty box. |
| `max` | `number` | No limit | The most tags there can be. |
| `check` | `(tag) => string \| false \| undefined` | — | Say why a tag isn't allowed. Return nothing if it's fine. |
| `name` | `string` | — | In a form, every tag is sent under this name. |
| `disabled` | `boolean` | `false` | Shows the tags, but nobody can change them, and a form doesn't send them. |

## Edge Cases

| Situation | What happens |
|---|---|
| Somebody holds Backspace to clear a word | It stops at the empty box, and doesn't eat the tags. Holding Enter on a ✕ takes one tag, too. |
| Somebody types a list without looking up | Each refused word keeps its comma, so the next one can't stick to it. |
| Several words in a pasted list are refused | They all stay in the box. The reason shown is for the last one. |
| It's full | The box still works, so the keyboard keeps its place, but it won't add more. |
| You take a tag away | The keyboard goes to the next tag, or to the box if that was the last one. |
| Somebody types Japanese or Chinese | Enter picks the word from their menu first, and only then adds a tag. |
| A very long tag | It wraps. |
| A tag needs a comma in it | It can't have one, unless it was already in `value`. Backspace turns that one back into words, and then it's two tags. |
| A form is reset | The box empties, and it goes back to the tags it started with. |
| Someone holds Enter a moment too long | It adds the tag, and doesn't send the form. |
| Your code sends the form with `requestSubmit()` | A half-typed word isn't sent, as nobody left the box. |
| Your list has two the same | It shows both. |
| JavaScript is off | The tags show, and a form sends them, but nobody can add more. |

## Dependencies

None beyond Svelte 5.20.

## File Structure

```
src/lib/components/TagInput.svelte       the component
src/lib/components/TagInput.md           this guide
src/lib/components/TagInput.test.ts      quick tests
src/routes/taginput/+page.svelte         the demo
tests/taginput.spec.ts                   tests in real browsers
```
