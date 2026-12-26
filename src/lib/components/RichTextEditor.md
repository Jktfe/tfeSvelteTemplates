# RichTextEditor

## What Does It Do? (Plain English)

Write a short letter, paste some notes or tidy up a paragraph. Select a few words and press **Clear formatting** to remove inline styling while keeping the words. To turn a heading or list back into a paragraph, press its own button again.

```svelte
<script lang="ts">
  import RichTextEditor from '$lib/components/RichTextEditor.svelte';
  let letter = $state('<p>Dear neighbour,</p>');
</script>

<RichTextEditor bind:value={letter} ariaLabel="Letter to the neighbour" />
```

Tab to the toolbar, move with Left and Right, and press Enter or Space. Home and End reach the first and last tools. Tab again to write. Shift+Tab returns to the last tool you focused. The list buttons follow the caret.

## How It Works (Pseudo-Code)

1. Parse incoming HTML in a template. Copy text and approved elements into an empty container, checking every child.
2. Keep paragraphs, line breaks, level-two headings, simple emphasis, links and lists. Drop inline styles, classes, images, SVG and scripts. Ordinary wrappers keep their words.
3. Check the parsed protocol of each link. Relative paths and fragments work, as do HTTP, HTTPS, mail and telephone links. Rejected links keep their words.
4. Insert cleaned clipboard HTML or plain text using the browser's editing commands. After an edit, clean a copy for the parent. Leave the live selection and undo history alone.

## Before you publish

**Clean the HTML on your server too.** Someone can submit content directly without ever opening the editor. For example, install `sanitize-html` on the server and run this on submitted strings before displaying them as HTML.

```ts
import sanitizeHtml from 'sanitize-html';

export function cleanLetter(submitted: string) {
  return sanitizeHtml(submitted, {
    allowedTags: ['p', 'br', 'h2', 'b', 'strong', 'i', 'em', 'u', 'ul', 'ol', 'li', 'a'],
    allowedAttributes: { a: ['href'] },
    allowedSchemes: ['https', 'http', 'mailto', 'tel'],
    allowProtocolRelative: false
  });
}
```

## State Flow Diagram

```text
Clipboard HTML → clean → insert → native undo history
Typing or toolbar → edit → clean a copy → value and onChange
External value → wait for focus to leave → clean → replace draft
```

## Props Reference

| Prop | Default | Use |
| --- | --- | --- |
| `value` | `''` | Bind this string to receive cleaned HTML. |
| `onChange` | unset | Run a callback when a local edit changes the cleaned HTML. |
| `ariaLabel` | Rich text editor | Give each editor on a page a distinct name. |
| `placeholder` | Start writing… | Show a hint while the editor is empty. |
| `disabled` | `false` | Turn off editing and the toolbar. |

## Edge Cases

- An outside update waits while the editor or toolbar has focus. If you type again before leaving, the newer local edit wins. Text composition finishes before edits go to the parent.
- Undo and redo use the browser's history. Some browsers group typing and several formatting changes into one step. Replacing a draft from outside can reset that history.
- In the link prompt, cancel to leave the selection alone or submit an empty address to remove the link.
- Pasting keeps basic markup. Word-specific styling and layout may disappear. All drops are disabled, including moving words within a letter. Use cut and paste to move them.

## Dependencies

Copy just the Svelte 5 component. The optional server example uses `sanitize-html`. The editor uses the browser's deprecated `execCommand` because it preserves native undo.

## File Structure

- `RichTextEditor.svelte` contains the editor, toolbar, icons and cleaning rules.
- `RichTextEditor.test.ts` covers incoming HTML, focus and composition.
- `tests/richtexteditor.spec.ts` exercises formatting, paste and undo in browsers.

## Theming

The colours follow `data-theme="light"` or `data-theme="dark"` and otherwise follow the system. Set `--rte-bg` and `--rte-fg` to customise the writing area.
