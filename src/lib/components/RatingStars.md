# RatingStars

## What Does It Do? (Plain English)

A row of stars. People press one to give a rating, or, with `readonly`, just look at one.

```svelte
<RatingStars label="Rate the box" bind:value={rating} />
<RatingStars label="Shoe box" value={4.3} readonly />
```

## How It Works (Pseudo-Code)

```
giving a rating:
  one radio button for each star, in a named group
  CSS fills the chosen star and those before it
  a mouse pointing at a star shows that many instead
  Clear sets 0 and puts the keyboard on the first star

showing a rating:
  one picture, read as "Shoe box: 4.3 out of 5"
  outline stars, with solid ones on top, cut off at value / max
```

## Giving a Rating

`value` is `0` until somebody chooses, so check for that before saving it. It is a whole number. Give it a `name` to send it with a form; a reset button goes back to where it started.

## Size and Colour

Size follows `font-size`, though each star you can press stays at least 44px. Full stars are solid and empty ones are outlines, so colour is never the only difference. To recolour them, use two CSS variables.

Set these on the stars or on anything around them:

```css
.reviews {
  --rating-star-filled: #e11d48;
  --rating-star-edge: #9f1239;
}
```

## State Flow Diagram

```
value 0 (Clear hidden) ── press a star ──> value n (Clear shown)
        ^                                        │
        └──────────── press Clear ───────────────┘
form reset ──> the value it started with
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | `string` | `'Rating'` | What is being rated. Screen readers say this. |
| `value` | `number` | `0` | The rating. Bindable. `0` means none. |
| `max` | `number` | `5` | How many stars. |
| `readonly` | `boolean` | `false` | Show a rating without changing it. |
| `name` | `string` | none | The answer's name in a form. |

## Edge Cases

- A fraction is rounded when giving a rating; show averages with `readonly`.
- With `readonly`, a value below `0` or above `max` is kept inside them.
- Many stars wrap onto a second line when giving a rating, but not with `readonly`. Ten large ones can be wider than a phone.

## Coming From the Old Version

- `onChange` has gone: use `bind:value`.
- `ariaLabel` is now `label`.
- `size` has gone: set `font-size` around the stars.
- `filledColor` and `emptyColor` have gone: use the two CSS variables. `--rating-star-empty` and `--rating-focus-ring` have gone too.
- `class` has gone: wrap the stars instead.

## Dependencies

Svelte 5. Nothing else.

## File Structure

```
src/lib/components/RatingStars.svelte    # the component
src/lib/components/RatingStars.md        # this guide
src/lib/components/RatingStars.test.ts   # tests
src/routes/ratingstars/+page.svelte      # demo
```
