# WordCloud

## What Does It Do? (Plain English)

WordCloud shows which words matter most by making them bigger. Use it for popular topics, survey answers, or votes for breakfast. The words can be plain text, links or buttons.

## How It Works (Pseudo-Code)

```text
find the lightest and heaviest words
give every word a size in between
put the heaviest in the middle, with the rest before and after it in turn
let the browser wrap them like a paragraph
```

## Where the Numbers Come From

`weight` can be any number, such as how many people voted for a word:

```js
const words = [
  { text: 'coffee', weight: 42 },
  { text: 'tea', weight: 17 },
  { text: 'jam', weight: 3 }
];
```

Only the difference between them matters: 42, 17 and 3 look the same as 420, 170 and 30. The size grows with the square root of the weight, so one very popular word doesn't make all the others tiny.

## Why the Words Never Overlap

Most word clouds work out a place for each word, then check whether any have crashed into each other. This one lets the browser lay them out as text, and text never lands on top of itself. That includes the words on their side: `writing-mode: vertical-rl` makes them take up tall, narrow spaces.

Sizes are partly in `cqi`, which means "a hundredth of the space I'm in". That's how the whole cloud shrinks to fit a phone.

## State Flow Diagram

```text
words arrive ──▶ still
still ── point at a link or button ──▶ that word grows, the others step back
reduced motion ──▶ still from the start
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `words` | `{ text, weight, href? }[]` | — | The words. `href` makes one a link. |
| `minSize` | `number` | `16` | Text size of the lightest word, in pixels. |
| `maxSize` | `number` | `64` | Text size of the heaviest word, in pixels. |
| `palette` | `string[]` | Five colours | Your own colours, used in turn. |
| `turn` | `boolean` | `false` | Stand every third word on its side. |
| `onWordClick` | `(word) => void` | — | Makes the words buttons, and tells you which was pressed. |
| `label` | `string` | `'Word cloud'` | What the cloud shows, for screen readers. |
| `class` | `string` | `''` | A class for the outer element. |

## Edge Cases

- **The exact order or numbers matter?** Show a list or a chart as well. Nobody can tell 41 from 42 by size, and screen readers don't read sizes out.
- **The built-in colours** mix in the text colour around the cloud, so they can be read on light and dark pages.
- **Your own `palette`:** check each colour can be read on your background, in light and dark.
- **In a space narrower than 600px,** words shrink to match, but never below 12px.
- **All the weights are the same:** every word gets the smallest size. Raise `minSize` if that's too small.
- **A very long word** breaks onto a second line instead of sticking out.

## Dependencies

Svelte only.

## File Structure

- `WordCloud.svelte` — copy this file.
- `WordCloud.test.ts` and `tests/word-cloud.spec.ts` — tests.
- `src/routes/wordcloud/+page.svelte` — live examples.
