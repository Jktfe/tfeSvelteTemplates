# UploadDropzone

## What Does It Do? (Plain English)

UploadDropzone is a box for choosing files. People can press it, drop files on it, or paste them.

It checks each file, and says what's wrong in plain words: "holiday.mov is 2 GB. The limit is 10 MB." Good files go in a list, with a small picture of each image, and a button to take them off again.

**It doesn't upload anything by itself.** Put it in a form and it sends the files, like any other file box. Or use `bind:files` and send them your own way. There's an example of each below.

## How It Works (Pseudo-Code)

```
when files are chosen, dropped or pasted:
  for each one:
    if it's the wrong kind, or too big: say so
    otherwise: keep it
  if there are now too many: leave out the last ones, and say so
  put the whole list back into the file box

when someone removes a file:
  take it off the list
  put the list back into the file box
```

## The Core Concept: What You See Is What Gets Sent

Underneath, there's an ordinary `<input type="file">`. That's why the keyboard, screen readers and forms all work without any help from us.

But that box only remembers the last choice. Choose two files, then one more, and a form would only send the third. It doesn't know about files that you paste or remove, either.

So each time our list changes, we write all of it back into the box:

```ts
const list = new DataTransfer();
for (const file of files) list.items.add(file);
input.files = list.files;
```

## Sending The Files

**The easy way is a form.** Give the box a `name`, and it works like any other field:

```svelte
<form method="POST" enctype="multipart/form-data">
  <UploadDropzone name="cv" accept=".pdf" required />
  <button>Send</button>
</form>
```

Then, in `+page.server.ts` beside it:

```ts
import { fail } from '@sveltejs/kit';

export const actions = {
  default: async ({ request }) => {
    const files = (await request.formData()).getAll('cv') as File[];
    // Check again here. Somebody can send you a file without ever using your page.
    if (files.some((file) => file.size > 10_000_000)) return fail(400, { problem: 'Too big' });
    for (const file of files) console.log(file.name, file.size); // Save it somewhere instead.
  }
};
```

**To show how far it's got,** send each file yourself. `extra` adds whatever you like to each row:

```svelte
<script lang="ts">
  import UploadDropzone from '#lib/components/UploadDropzone.svelte';

  let files = $state<File[]>([]);
  let progress = $state<Record<string, number>>({});

  function send(file: File) {
    const request = new XMLHttpRequest(); // fetch can't tell you how much has been sent.
    request.upload.onprogress = (event) => (progress[file.name] = event.loaded / event.total);
    request.open('POST', '/upload'); // Your own address.
    request.send(file);
  }
</script>

<UploadDropzone bind:files>
  {#snippet extra(file)}
    <progress value={progress[file.name] ?? 0} aria-label="Sending {file.name}"></progress>
  {/snippet}
</UploadDropzone>
<button onclick={() => files.forEach(send)}>Send</button>
```

## Dropping A File In The Wrong Place

The whole component catches files, including the list. The rest of your page doesn't. If someone misses, the browser opens the file, and your page is gone.

That part of the page is yours, so we leave it alone. These lines make a miss do nothing:

```svelte
<svelte:window
  ondragover={(event) => event.preventDefault()}
  ondrop={(event) => event.preventDefault()}
/>
```

## State Flow Diagram

```
             choose, drop or paste
  ┌───────┐ ─────────────────────► ┌──────────────┐
  │ empty │                        │ check each   │
  └───────┘ ◄──┐                   │ file         │
               │                   └──┬────────┬──┘
               │                 good │        │ not good
               │ remove the           ▼        ▼
               │ last one       ┌──────────┐ ┌──────────────┐
               └─────────────── │ list,    │ │ say what's   │
                                │ and form │ │ wrong        │
                                └──────────┘ └──────────────┘
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `files` | `File[]` | `[]` | The files people have chosen. Use `bind:files`. |
| `label` | `string` | `'Add files'` | The large words in the box. |
| `accept` | `string` | Anything | The kinds of file to take: `'image/*'`, `'.pdf'`, or several with commas between them. |
| `maxFiles` | `number` | `8` | How many. With 1, a new file takes the place of the old one. |
| `maxMB` | `number` | `10` | The biggest that each file can be, in megabytes. |
| `name` | `string` | None | What a form calls the files when it sends them. |
| `required` | `boolean` | `false` | Whether a form needs at least one file. |
| `disabled` | `boolean` | `false` | Stops people adding and removing files. |
| `extra` | `Snippet<[File]>` | None | Anything to add to each file's row. |

**Colour:** set `--dropzone-color` on anything around it. It follows light and dark by itself.

**Other words:** the rest of the wording is in the file, ready to change. Look for `limits`, `kinds` and `problems`.

### Moving From the Old Version

| Before | Now |
|--------|-----|
| `files`, `onChange`, `onFilesAdded`, `onRemove` | `bind:files`. Each one is the browser's own `File`, so `item.file` is now just `file`. |
| `maxSize={5 * 1024 * 1024}` | `maxMB={5}` |
| `multiple={false}` | `maxFiles={1}` |
| `title` | `label` |
| `description`, `browseLabel`, `emptyLabel`, `class` | Gone. |
| `onFilesRejected` | Gone. The box says what's wrong itself. |
| `status`, `progress`, `onRetry` | Gone, as it never uploaded anything. Show your own with `extra`. |
| `fileItem` | `extra`, which adds to a row and doesn't replace it. |

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| Someone drops a folder | It asks them to open it, and choose the files inside. |
| They choose the same file again after removing it | It comes back. |
| The form is reset | The list empties. |
| Someone chooses a file before the page has finished loading | It's kept, and checked once the page is ready. |
| A file has no type, so `image/*` can't match it | It's refused. Some computers don't know `.heic` photos, so add `.heic` to `accept` as well. |
| A picture can't be drawn | The letters from the end of its name show instead. |
| It's inside a disabled `<fieldset>` | It doesn't take dropped or pasted files, either. |
| Someone renames `film.mov` to `film.pdf` | It's taken, as nobody has looked inside. Check on your server. |
| There's no JavaScript | You can still choose files and send the form, but nothing is checked or listed. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/UploadDropzone.svelte
src/lib/components/UploadDropzone.md
src/lib/components/UploadDropzone.test.ts
src/routes/uploaddropzone/+page.svelte
tests/uploaddropzone.spec.ts
```
