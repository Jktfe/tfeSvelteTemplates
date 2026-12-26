# Lightbox - Technical Logic Explainer

## What Does It Do? (Plain English)

Lightbox shows a grid of small pictures. Click one and it grows to fill the screen. From there you can swipe, use the arrow keys or press the buttons to see the rest. On a phone you can pinch to look closer, and pull down to close. Videos work too. Close it, and the picture shrinks back into its place in the grid.

**Think of it like:** a contact sheet on a light table. Glance across the small prints, pick one up, then slide along to its neighbours.

It used to be called MediaLightboxPro.

---

## How It Works (Pseudo-Code)

```
state:
  open  = false
  index = 0            # which picture is showing

ON small picture click (i):
  index = i
  grow the small picture into the big one while:
    open the dialog
    scroll the row of big pictures to number i

ON Next or ArrowRight:       index = index + 1, slide there (after the last comes the first)
ON Previous or ArrowLeft:    index = index - 1, slide there
ON swipe:                    index = the picture now in view

ON pull down (on a phone):   the viewer scrolls off the screen, then closes
ON pinch:                    hold the row still, so a finger looks round the picture

ON Close / Esc / click beside the picture:
  shrink the big picture into its small one while:
    close the dialog
    move focus to that small picture
```

---

## The Core Concept: Scrolling Does The Work

There's no code here that follows a finger. Everything you can do with one is scrolling, which the browser already does well.

- **Swiping.** The big pictures sit in a row, each as wide as the screen. `scroll-snap-type` makes a swipe stop neatly on one.
- **Pulling down.** On touch screens, there's an empty screen above the pictures. A long pull scrolls up to it, and we close the viewer. A short pull springs back.
- **Pinching.** That's the browser's own zoom. While you're zoomed in, we set `overflow: hidden` on the row, so a finger moves round the picture. It can't swipe or close it by mistake.

---

## Large Photos

A photo from a phone can be 5 MB. Forty of those would take a long time to load, just to show forty small pictures. So you can give each one a smaller copy:

```ts
{ id: 'beach', title: 'The beach', src: '/beach.jpg', small: '/beach-small.jpg', alt: 'A sandy beach' }
```

The gallery shows the small ones. A big one is only fetched when you open it or reach the one beside it, and the small copy stands in until it arrives. Make both the same shape, or the picture will change shape when the big one lands.

**`small` is optional.** Without it, the gallery uses the full picture. That's fine for a handful of photos, and slower for a lot of them.

---

## What The Browser Does For Us

| Job | Native feature |
| --- | --- |
| Keep the keyboard inside the viewer, and close on Esc | `<dialog>` with `showModal()` |
| Grow and shrink the picture | View Transitions |
| Stop each swipe neatly on a picture | CSS `scroll-snap-type` |
| Hold the page still behind it | `html:has(.ml-viewer[open])` |

A View Transition needs one trick. The browser takes a picture of the page before and after a change, and moves whatever has the same `view-transition-name` in both. So `morph()` gives the name to the small picture first, then hands it to the big one. Browsers without View Transitions open the viewer straight away.

---

## Keyboard & Accessibility

| Key | Action |
| --- | --- |
| `Enter` / `Space` on a small picture | Opens the viewer there |
| `ArrowRight` / `ArrowLeft` | Next / previous, looping at the ends |
| `Tab` / `Shift+Tab` | Moves between the viewer's controls. The page behind cannot be reached. |
| `Escape` | Closes the viewer |

While a video has focus, the arrow keys belong to the video. Closing returns focus to the small picture you were last looking at. Each change of picture announces its title and position. For people who ask for less motion, nothing grows or slides.

---

## State Flow Diagram

```
   ┌────────────────────┐   click picture i    ┌────────────────────┐
   │  GALLERY           │ ───── grows ───────▶ │  VIEWER            │ ──┐ swipe,
   │  open = false      │                      │  open = true       │   │ arrows,
   │                    │ ◀──── shrinks ────── │  index = i         │ ◀─┘ buttons
   └────────────────────┘   Close, Esc, a      └────────────────────┘
     focus on picture i     click beside it,     index changes
                            or a pull down
```

---

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `items` | `LightboxItem[]` | — (required) | Pictures and videos. See the table below. |

Each item:

| Field | Type | Description |
|-------|------|-------------|
| `id` | `string` | Unique in the gallery. |
| `title` | `string` | Shown under the small picture and at the top of the viewer. |
| `src` | `string` | Address of the picture or video. |
| `alt` | `string` | What it shows, for people who cannot see it. |
| `caption` | `string` | Optional. Shown under the big picture. |
| `type` | `'image' \| 'video'` | Optional. Pictures are the default. |
| `small` | `string` | Optional. A smaller copy for the gallery. For a video, it's the picture shown before it plays. |
| `captions` | `string` | Videos only. Address of a `.vtt` captions file. Add one if there is speech. |

## Moving From the Old Version

| Before | Now |
|--------|-----|
| `title="Our trip"` | Write your own heading above the gallery. |
| `class` | Put a `<div class="…">` round it. |
| `poster` on a video | `small` |
| `nextMediaIndex`, `previousMediaIndex`, `mediaCounter` | Gone. Each was one line: `(i + 1) % length`, `(i - 1 + length) % length` and `` `${i + 1} / ${length}` ``. |

---

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| `items` is empty | The grid is empty, so nothing can be opened. |
| Only one item | The previous and next buttons are left out, and the arrow keys do nothing. |
| The picture being shown is removed from `items` | The viewer closes. If a different one is removed, you stay where you are. |
| Very large text, or a long title or caption | The words scroll, so the picture keeps its space. |
| A video has no `small` picture | An early frame is shown instead. Some phones show nothing until it plays, so it's safer to add one. |
| You move past a playing video | It pauses. |
| You close it while zoomed in | The page stays zoomed until you pinch out. Browsers don't let a page undo that. |
| You press Back on a phone | It goes to the page before, as Back always does. Some browsers may close the viewer first. |
| You hold Enter a moment too long | It opens once, or closes once. |
| You use a mouse wheel | It never closes the viewer. Pulling down is only for touch screens. |
| Your page reads right to left | The pictures still run left to right, to match the buttons. Captions read whichever way their words do. |
| Someone selects a caption's words, and lets go beside it | It stays open. A click only closes it if the press started in the empty space too. |
| Two galleries on one page | They work separately. |
| Reduced motion, or no View Transitions | The viewer opens and closes at once. |

---

## Dependencies

- Zero external dependencies: Svelte 5, scoped CSS and native browser features.

---

## File Structure

```
src/lib/components/Lightbox.svelte     # the component
src/lib/components/Lightbox.md         # this file (rendered inside ComponentPageShell)
src/lib/components/Lightbox.test.ts    # vitest unit tests
tests/lightbox.spec.ts                         # browser tests
src/routes/lightbox/+page.svelte       # demo page
```
