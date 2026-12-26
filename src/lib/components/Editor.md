# Editor

## What Does It Do? (Plain English)

A pop-up form for adding a card or changing one. A small preview at the top changes as you type, so you can see what you're making. When you save, it hands the finished card to your code.

It's also a good starting point for any form in a pop-up. Swap the fields for your own and the rest still works.

```svelte
<script lang="ts">
  import Editor, { type EditorData } from '#lib/components/Editor.svelte';

  let open = $state(false);

  async function save(card: EditorData) {
    const reply = await fetch('/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(card)
    });
    if (!reply.ok) throw new Error('The server said no.');
    open = false;
  }
</script>

<button onclick={() => (open = true)}>New card</button>

{#if open}
  <Editor usingDatabase onSave={save} onCancel={() => (open = false)} />
{/if}
```

## How It Works (Pseudo-Code)

```
when it appears:
    copy the card you were given, so the original stays as it was
    open the dialog

when Save is pressed:
    the browser checks every field
        if one is wrong: go to it, say why, and stop
    remove spaces from the ends of the words, and check again
    show "Saving…" and wait for onSave
        if it fails: show the reason, and keep everything that was typed

when it is closed without saving:
    call onCancel
```

## The Core Concept: Let the Browser Check the Form

This component used to have about a hundred lines of checking code. Now each rule is one word on the field:

```svelte
<input name="heading" required maxlength="255" />
<input name="imageSrc" type="url" required />
```

If something is missing, the browser stops the save, moves to that field, and explains the problem in the reader's own language.

The Save button is never greyed out for a mistake. A button that does nothing gives no clue what's wrong. This one takes you to the problem.

Red outlines use `:user-invalid`. Unlike `:invalid`, it waits until someone has had a chance to fill the field in, so a new form doesn't start out covered in red.

**The browser's checks help people; they don't protect your data.** Anyone can send your server anything, so check it there too.

## Accessibility: The Native Dialog

`showModal()` keeps the keyboard inside the form and closes it on Escape. When the Editor goes away, focus returns to whatever opened it.

Clicking outside closes the form only if nothing has been changed, so a stray click can't lose your work. Escape and Cancel always close it.

Every field has a visible label. The colours are ordinary radio buttons with names, so nobody has to tell pink from purple by eye.

## Saving to a Database

The Editor never talks to a server itself. `onSave` gets the card, and what happens next is up to you. The demo on this site sends it to `/editor/api`:

| Layer | File | Job |
|---|---|---|
| Web address | `src/routes/editor/api/+server.ts` | Checks who you are and what you sent |
| Database | `src/lib/server/editorData.ts` | Reads and writes the cards |
| Tables | `database/schema_editor.sql` | Creates the table, with sample data |

Without a database, or if you aren't signed in, the demo keeps cards on the page until you reload. Deleting only hides a card in the database, so it can be brought back.

## State Flow Diagram

```
             shown with {#if}
                    │
                    ▼
   ┌──────────► EDITING ──── Escape, Cancel, or a click ───► onCancel
   │                │         outside if nothing changed
   │              Save
   │                ▼
   │         all fields fine? ── no ──► go to the first problem ──┐
   │                │ yes                                          │
   │                ▼                                              │
   │             SAVING ─── worked ──► you hide it                 │
   │                │                                              │
   │             failed: show why                                  │
   └────────────────┴──────────────────────────────────────────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `mode` | `'create' \| 'edit'` | `'create'` | Changes the title and the save button. |
| `initialData` | `Partial<EditorData>` | `{}` | Fills in the form to begin with. Extra details, such as `id`, are passed back when you save. |
| `usingDatabase` | `boolean` | `false` | Unless this is `true`, a note says that changes won't be kept. |
| `onSave` | `(card: EditorData) => void \| Promise<void>` | – | Gets the finished card. Throw an error if saving fails, and the form shows its message. |
| `onCancel` | `() => void` | – | It was closed without saving. Hide the Editor here. |

`bgColor` is saved as a Tailwind class name, such as `bg-lime-100`, which this site's cards understand. Paper is the exception: it is saved as the colour itself, `#fbf7ee`. You don't need Tailwind: change the `colours` list at the top of the file to save anything you like.

### Changing the look

The page or a section can set `data-theme="light"` or `data-theme="dark"`. Without either, the Editor follows the system.

| Property | Light | Dark | Used for |
|---|---|---|---|
| `--ed-surface` | `#ffffff` | `#1b1e24` | Background |
| `--ed-text` | `#111827` | `#f1f5f9` | Words |
| `--ed-muted` | `#59636f` | `#a8b3c2` | Hints |
| `--ed-field` | `#ffffff` | `#12151a` | Inside the fields |
| `--ed-border` | `#8691a1` | `#6c7888` | Around fields and buttons |
| `--ed-line` | `#e5e7eb` | `#333a45` | Dividing lines |
| `--ed-accent` | `#1d62d8` | `#8ab8ff` | Save button and focus rings |
| `--ed-on-accent` | `#ffffff` | `#0b1524` | Words on the save button |
| `--ed-problem` | `#b42318` | `#ff9c92` | Errors |
| `--ed-note` | `#fef3c7` | `#3b2f10` | The "won't be kept" note |

Repeat the class name so that your rule wins:

```css
body .editor.editor {
  --ed-accent: #7c3aed;
}
```

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| A field contains only spaces | It counts as empty. |
| Someone keeps typing while it saves | They can't: the fields are locked until it finishes. If saving fails, they are unlocked with everything still there. |
| Save is pressed twice | The second press is ignored while the first is still saving. |
| `onSave` throws an error | The form stays open and moves to the error's message, next to the button to try again. |
| The image address is wrong or the picture is missing | The preview shows an empty space. An address that isn't a web address stops the save. |
| An address on your own site, such as `/photo.jpg` | It's refused, because the browser wants a full address. Change `type="url"` to `type="text"` to allow it. |
| `initialData` changes while the form is open | Nothing changes, so typing is never overwritten. |
| `bgColor` isn't one of the choices | None is ticked, and the colour is kept unless you pick another. |

## Dependencies

- **Svelte 5**. Nothing else to install or copy.

## File Structure

```
src/lib/components/Editor.svelte      the component: the only file to copy
src/lib/components/Editor.md          this guide
src/lib/components/Editor.test.ts     unit tests
tests/editor.spec.ts                  browser tests
src/routes/editor/                    the demo page and its /editor/api
src/lib/server/editorData.ts          optional: reading and writing a database
database/schema_editor.sql            optional: the table, with sample data
```
