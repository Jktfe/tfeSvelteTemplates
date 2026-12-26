# CodeBlock

## What Does It Do? (Plain English)

Show source code with syntax colours. The Copy button and ordinary text selection leave out the line numbers, generated terminal prompts and diff markers.

Put **CodeBlock.svelte** and **tokenize.ts** in the same folder. No package installation is needed.

```svelte
<script lang="ts">
  import CodeBlock from './CodeBlock.svelte';

  const code = 'const biscuits = 12;\nconst guests = 13;';
</script>

<CodeBlock {code} fileName="tea.ts" lineNumbers highlight="2" theme="auto" />
```

## How It Works (Pseudo-Code)

1. Detect the language or use the supplied hint. The tokenizer recognises TypeScript, JavaScript, Svelte, JSON, Bash and plain text.
2. Split into lines. For a diff, separate the first marker column from the source.
3. Render tokens as ordinary Svelte text. CSS adds the labels so a mouse selection leaves them behind.
4. Measure the code and its container. Add a Tab stop only when there is horizontal overflow.
5. Copy the source on request and announce the result.

## State Flow Diagram

```text
Source → Lines → Tokens → Selectable text
               ↘ Copy → Copied or Copy failed → Ready
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `code` | `string` | required | Source text to render. |
| `language` | `Language \| string` | auto-detected | Language hint for the tokenizer. |
| `variant` | `'plain' \| 'lined' \| 'titled' \| 'diff' \| 'terminal'` | `'plain'` | Visual variant — `lined` adds gutter, `titled` adds header, `diff` colours `+`/`-` rows, `terminal` adds a prompt to each line. Supply one command per line without the prompt. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Type scale and padding. |
| `title` | `string` | `undefined` | Header label (forces header to render). |
| `fileName` | `string` | `undefined` | Header label, monospaced (forces header to render). |
| `lineNumbers` | `boolean` | variant default | Override the variant's gutter default. |
| `highlight` | `string` | `undefined` | Comma-separated 1-based line ranges (`"1,3-5,8"`). |
| `wrap` | `boolean` | `false` | Soft-wrap long lines instead of horizontal scroll. |
| `copyable` | `boolean` | `true` | Show the copy button when the Clipboard API is supported. |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'dark'` | Colour palette. `auto` follows the page or system theme. `terminal` variant ignores this. |
| `aria-label` | `string` | `'Code'` | Region label for screen readers. |

## Edge Cases

- **Diff** expects a single marker column. Each line may start with a plus, minus or space. Copy keeps both removed and added lines in order, without that first column. Use plain for literal patches.
- **Terminal** adds its own prompts. Supply the commands without prompts. Dollar signs in actual commands stay in the copy.
- **Whitespace** includes tabs, blank lines, leading and trailing spaces. The button preserves the supplied line endings. Browser selection uses the browser’s own line endings.
- **Keyboard** users can Tab to an overflowing block and pan with arrow keys. Turn on `wrap` to fit narrow columns.
- **Highlights** outside the block are ignored. Ranges can run in either direction.
- **Clipboard** support depends on the browser. When unavailable the button is hidden and the text is still selectable.
- **Syntax colours** are approximate. The tokenizer works one line at a time. Punctuation shares the surrounding text colour.

## Dependencies

Svelte 5 and the accompanying `tokenize.ts`. The former `htmlUtils.ts` dependency is gone. If you used the tokenizer’s separate escaping helpers elsewhere, import `escapeHtml` directly from `htmlUtils.ts` there.

## File Structure

- `CodeBlock.svelte` renders the header, text and controls.
- `tokenize.ts` detects languages and splits source into tokens.
- `CodeBlock.test.ts`, `tokenize.test.ts` and `tests/codeblock.spec.ts` cover formatting, selection, copying and keyboard navigation.
