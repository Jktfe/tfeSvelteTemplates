# LinkImageHover — Technical Logic Explainer

## What Does It Do? (Plain English)

LinkImageHover is a link that shows a picture of where it leads. Hover over it, or press Tab until you reach it, and the picture springs up beside the link. Move away, or press Escape, and it goes.

It suits writing with a lot of links in it: travel notes, reading lists, a portfolio. The link works like any other, so never put anything essential in the picture. Someone on a phone won't see it.

## How It Works (Pseudo-Code)

```
hovered = a mouse or pen is over the link
focused = someone reached the link with the keyboard
open    = (hovered or focused), the page isn't scrolling, and the picture isn't broken

when open changes:
  show or hide the preview, which is a popover

when something scrolls:
  hide the picture
  once it stops, show it again if the link is still on screen

when Escape is pressed:
  hovered = focused = false

when the picture fails to load:
  remember its address, so the preview stays closed
```

Everything else is ordinary HTML and CSS. The picture sits inside the link, so clicking it follows the link too.

## The Core Concept: Let the Browser Place It

A picture that floats beside a link has two classic problems. A parent with `overflow: hidden` can cut it off, and near the top of the screen there's no room for it.

The browser now solves both:

```css
.link {
	anchor-name: --my-link;
}

.preview {
	position-anchor: --my-link; /* stay beside this link */
	position-area: top; /* above it */
	position-try-fallbacks: flip-block; /* or below, if there's no room */
}
```

The `popover` attribute does the rest. It lifts the preview above the whole page, where no parent can cut it off.

## Touch Screens

A finger can't hover. Some previews make the first tap open the picture and the second tap follow the link, but then the link seems broken the first time someone taps it.

Here, one tap follows the link. The component checks what kind of pointer arrived, so a laptop with a touch screen gets the preview for its mouse and a normal link for a finger.

## CSS Animation Strategy

The picture starts small and tilted, then springs to full size. `@starting-style` tells the browser where to begin each time the preview opens:

```css
@starting-style {
	.open img {
		scale: 0.8;
		rotate: -5deg;
	}
}
```

The timing curve goes slightly past the end before it settles, which gives the spring. There's a short wait before the picture appears, so pictures don't flash up as the pointer crosses a page.

When it closes, the picture fades, if the browser can hold it in place while it does. Other browsers, including Safari, close it at once.

For people who prefer less motion, the picture simply appears.

## State Flow Diagram

```
              mouse arrives, or Tab
   ┌────────┐ ─────────────────────► ┌────────┐
   │ closed │                        │  open  │
   └────────┘ ◄───────────────────── └────────┘
                mouse and focus leave,
             Escape, or the picture fails
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `href` | `string` | Required | Where the link goes. |
| `text` | `string` | Required | The words of the link. |
| `imageSrc` | `string` | Required | The picture to show. |
| `imageAlt` | `string` | `''` | What the picture shows, if it adds something the link's words don't say. Screen readers read it after the link. |
| `imageSize` | `string` | `'176px'` | Width and height of the picture, as any CSS length. |
| `target` | `string` | None | Use `"_blank"` to open the link in a new tab. |

The link takes its colour from the text around it. The picture's frame follows `data-theme="light"` or `data-theme="dark"`, or the system if neither is set.

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| No room above the link | The picture opens below it. |
| The link is at the side of the screen | The picture slides along to stay on screen. |
| The screen is short, or the picture is very large | The picture shrinks to fit above or below the link. |
| The page scrolls | The picture hides, then comes back beside the link if it's still on screen. |
| A parent has `overflow: hidden` | The picture still shows in full. |
| The picture is missing | Nothing opens, and the link still works. |
| Dozens of links on one page | No pictures are downloaded until someone asks to see one. |
| The picture isn't square | It's cropped to a square from the middle. |
| An older browser | The picture shows above the link, or at the bottom of the screen. |

## Dependencies

None beyond Svelte 5. The component works with or without Tailwind.

## File Structure

```
src/lib/components/LinkImageHover.svelte     # the component
src/lib/components/LinkImageHover.md         # this guide
src/lib/components/LinkImageHover.test.ts    # unit tests
tests/link-image-hover.spec.ts               # tests in real browsers
src/routes/linkimagehover/+page.svelte       # the demo page
```
