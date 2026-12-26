# FolderFiles

## What Does It Do? (Plain English)

A filing cabinet for picking files. Point at a folder and the drawer slides open to show what it is about. Click it and the folder opens, with everything inside listed under "All items". Click a file, or drag it across, and it glides over to "Selected". Click it again to put it back. On a phone there is one list, and a tap ticks a file where it is.

Use it when people choose from things that already live in groups: photos in albums, documents in projects, or recipes in collections.

```svelte
<FolderFiles {folders} {files} bind:selectedIds />
```

`selectedIds` is a plain list of the chosen files' ids. It covers every folder and is kept when a folder closes.

## How It Works (Pseudo-Code)

```
keep one list: selectedIds

when a folder is clicked:
    remember its id
    show the dialog

while it is open:
    its files  = files whose folderId matches
    Selected   = its files that are in selectedIds
    All items  = its files that are not

on a phone, show one list, and tick the files in selectedIds

when a file is clicked, or dropped on the other side:
    if its id is in selectedIds, take it out
    otherwise, add it
    announce the move
    put the keyboard on the next file in that list
```

## The Core Concept: One List, Split in Two

It looks like two lists, but only one thing is stored: which ids are selected. Both sides are worked out from that.

```ts
const selected = folderFiles.filter((file) => selectedIds.includes(file.id));
const allItems = folderFiles.filter((file) => !selectedIds.includes(file.id));
```

If each side were its own list, moving a file would mean two changes, and forgetting one would lose the file or show it twice. With one list, that cannot happen.

## CSS Animation Strategy

**The drawer** needs no JavaScript. In CSS, `~` means "everything after this", so one rule moves the folders in front, and the drawer, out of the way:

```css
@media (hover: hover) {
  .ff-folder:is(:hover, :focus-visible) ~ * {
    translate: 0 var(--slide);
  }
}
```

The drawer only slides where there is something to point with. After a tap it would be left hanging open.

**The gliding files** note where a card was, let it jump to its new place, then slide it there from the old one. The page's layout is final straight away, so moving several files quickly works too. Svelte's `animate:flip` does the same for the cards that close the gap.

Both take no time at all if the reader has asked for less motion.

## Accessibility: The Native Dialog

`showModal()` keeps the keyboard inside the folder, closes it on Escape, and puts you back on the folder you came from.

Dragging is an extra for a mouse, never the only way. It is off for fingers, so a swipe always scrolls. Every file is a real button, so a mouse, a finger, the keyboard and a screen reader all work the same way.

After a move, the button you pressed is no longer there. The component moves focus to the next file, so you can press Enter several times to pick several files.

## Data From a Database

The component only needs two lists, so it does not care where they come from. On this site they come from `src/lib/server/folderFiles.ts`, which reads a Postgres database, or uses sample data if there isn't one.

Two things to know if you use it:

- **Deleting only hides.** `deleteFolder` marks the folder's files as inactive, then the folder, so nothing is lost for good. These are two separate steps. In a real app, run them as one transaction so that a failure can't leave the job half done.
- **The tables hold more than the component shows.** Columns such as `pages` and `metadata` are left alone for your own code.

## State Flow Diagram

```
        click a folder
CABINET ───────────────► FOLDER OPEN ◄──────────────┐
   ▲                          │                     │
   │                          │ click, Enter        │ focus the
   │                          │ or drop a file      │ next file
   │                          ▼                     │
   │                    selectedIds changes ────────┘
   │
   └── Escape, the close button, or a click beside it
       (selectedIds is kept)
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `folders` | `Folder[]` | `[]` | The folders. The last one is at the front of the drawer. |
| `files` | `FileItem[]` | `[]` | Every file, for all the folders. |
| `selectedIds` | `number[]` | `[]` | Ids of the chosen files. Use `bind:selectedIds` to read or change them. |

**A folder** needs an `id`, a `label` and a `color`, which can be any CSS colour. Its optional `description` shows inside the open folder, and on the cabinet when you point at it.

**A file** needs an `id`, a `title`, a `previewText`, and the `folderId` it belongs in. `subtitle` is optional.

### Changing the colours

The page or a section can set `data-theme="light"` or `data-theme="dark"`. Without either, the component follows the system.

| Property | Light | Dark | Used for |
|---|---|---|---|
| `--ff-cabinet` | `#e6e8ec` | `#15181c` | Behind the folders |
| `--ff-drawer` | `#cfd4db` | `#2a2f37` | The front of the drawer |
| `--ff-handle` | `#8b95a3` | `#7b8594` | The drawer's handle |
| `--ff-paper` | `#ffffff` | `#f4f1e8` | Paper labels |
| `--ff-ink` | `#1a202c` | `#1a202c` | Words on the labels |
| `--ff-surface` | `#ffffff` | `#1e2126` | The open folder and its files |
| `--ff-tray` | `#f1f3f6` | `#15181c` | Behind each list of files |
| `--ff-border` | `#d5dae1` | `#3a424e` | Outlines |
| `--ff-text` | `#1a202c` | `#f1f5f9` | Main text |
| `--ff-muted` | `#5a6475` | `#a3aebd` | Smaller text |
| `--ff-focus` | `#146ef5` | `#8ab8ff` | Keyboard focus, and where a file will drop |

Repeat the class name so that your rule wins:

```css
body .ff-open.ff-open {
  --ff-surface: #fdf6e3;
}
```

## Edge Cases

| Situation | What happens |
|-----------|--------------|
| A folder has no files | It opens and says it is empty. |
| A very pale or dark folder colour | Names sit on paper labels, so they stay readable. |
| A long folder name | It is shortened with "…" on the tab. In an open folder it is shown in full, and scrolls if it is very long. |
| A screen 40rem wide or less | One list, with a tick on each picked file. |
| Touch screens | Tap to pick. Nothing drags, and the drawer doesn't slide. |
| JavaScript is off | The cabinet shows, but folders don't open. |
| The open folder is removed from `folders` | The folder closes. |
| A selected file is removed from `files` | Its id stays in `selectedIds`, so filter your own list when you use it. |
| `selectedIds` is not bound | Choices are remembered until the component leaves the page. |
| Thousands of files | They all load at once, so split them into smaller groups first. |

## Dependencies

- **Svelte 5.7 or newer**, for `prefersReducedMotion` and `MediaQuery`. The animations come with Svelte.
- Nothing else to install or copy. The `Folder` and `FileItem` types are in the component file.

## File Structure

```
src/lib/components/FolderFiles.svelte     the component: the only file to copy
src/lib/components/FolderFiles.md         this guide
src/lib/components/FolderFiles.test.ts    unit tests
tests/folderfiles.spec.ts                 browser tests
src/routes/folderfiles/                   the demo page
src/lib/server/folderFiles.ts             optional: load and save with a database
database/schema_folderfiles.sql           optional: the tables, with sample data
```
