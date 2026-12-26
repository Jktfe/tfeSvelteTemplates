# MeshGradient

## What Does It Do? (Plain English)

Soft pools of colour drift about and melt into each other, like a lava lamp or the northern lights. Put it behind a big heading, and a plain page feels alive.

## How It Works (Pseudo-Code)

```text
fill the box with the first colour
for each of the other colours
  draw a big circle that fades out towards its edge
  slide it side to side, for ever
  slide it up and down too, but taking a different time
put your words on top
```

## Why It Never Looks Like a Loop

If a pool went side to side and up and down in the same time, it would slide along one line, back and forth. You'd soon notice.

So the two take different times. Sideways might take 5 seconds, and down might take 7. The pool wanders all over the box, and takes over a minute to get back to where it began. Every pool has its own pair of times, so no two move together.

```css
animation:
  across calc((5s + var(--i) * 0.3s) / var(--speed)) … alternate,
  down calc((7s + var(--i) * 0.5s) / var(--speed)) … alternate;
```

`--i` is the pool's number: 0, 1, 2 and so on.

## Choosing Colours

- **The first is the back.** A dark one makes the others glow.
- **Four to eight colours** look best. With only two, there's just one pool.
- **Keep them all dark, or all light.** Words have to stay readable wherever the colours drift. The words start off white, so for light colours, set a dark `color` on your own class.

```svelte
<MeshGradient colors={['#fff7ed', '#fed7aa', '#fecdd3', '#ddd6fe']} class="peach">
  <h1>Good morning</h1>
</MeshGradient>

<style>
  :global(.peach) {
    color: #1c1917;
  }
</style>
```

## State Flow Diagram

```text
drifting ── the person prefers less motion, or it's paused ──▶ holding still
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `colors` | `string[]` | Northern lights | The first fills the back. Each of the others is a pool that floats about on it. |
| `speed` | `number` | `1` | `2` is twice as fast. |
| `paused` | `boolean` | `false` | Holds the colours still. |
| `children` | `Snippet` | — | What goes on top. |
| `class` | `string` | `''` | A class for the box, to set its size, corners or text colour. |

**Moving from the older version?** Use `colors` in place of `palette` and `blobCount`. `blur` and `opacity` have gone, because the pools are soft already. It also holds your words now, so you don't need to place it behind them yourself.

## Edge Cases

- **No height set?** It's at least `18rem` tall, and grows to fit what's inside.
- **Lots on one page?** Each pool is a big moving layer. One or two of these on a page is plenty, especially for phones.
- **Words that people need time to read:** movement behind them can distract. Pass `paused`, or offer a button that does.
- **Without JavaScript,** it still moves.

## Dependencies

None beyond Svelte 5.

## File Structure

- `MeshGradient.svelte` — copy this file.
- `MeshGradient.test.ts` and `tests/mesh-gradient.spec.ts` — tests.
- `src/routes/meshgradient/+page.svelte` — try it live.
