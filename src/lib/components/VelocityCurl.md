# VelocityCurl

## What Does It Do? (Plain English)

Wrap any content and it gently **bends with scroll speed** — fling the page and the content skews a degree or two, then settles back smoothly, like paper reacting to air. It makes scrolling feel physical without touching layout.

## How It Works (Pseudo-Code)

```
on scroll event: wake the rAF loop (passive listener, zero cost at rest)
each frame:
    velocity = |ΔscrollY| / Δt   (Δt clamped 1/240s..0.1s)
    activity → attack-fast / release-slow exponential smoothing
    write --velocity-curl (0..amount) to the wrapper
when activity < ε: write 0, cancel rAF, go idle
reduced motion: never start; the wrapper applies no transform at all
```

## The Attack/Release Curve

A raw velocity signal is unusable — trackpads emit tiny spikes that read as jitter. The sampler uses **asymmetric time constants**: attack τ≈25ms (a real fling registers instantly), release τ≈175ms (the settle is a slow exhale). The visible transform is a single CSS custom property driving `skewY` (or `rotateX` with perspective), so the browser composites it on the GPU.

## State Flow Diagram

```
resting ──scroll event──▶ sampling (rAF, writes --velocity-curl)
   ▲                          │
   └── activity < epsilon ◀───┘
reduced motion: resting forever (no listener, no transform)
```

## Props Reference

| Prop | Type | Default | Description |
|---|---|---|---|
| amount | `number` | `2` | Maximum bend in degrees |
| mode | `'skew' \| 'rotateX'` | `'skew'` | Bend style |
| attack | `number` | `0.025` | Attack time constant (s) |
| release | `number` | `0.175` | Release time constant (s) |
| disabledBelow | `number` | `0.02` | Activity epsilon for idling |
| class | `string` | `''` | Extra classes |

## Edge Cases

- **Background tabs**: dt clamping means a minute-long sleep can't spike the value on wake.
- **Reduced motion**: the scroll listener is never even attached.
- **Nested scrollers**: the sampler reads `window.scrollY` — for a nested scroller, wrap that scroller's content and scroll its container (or fork the sampler to take a ref).
- **Compositor cost**: one `will-change: transform` while active; released when idle.

## Dependencies

Zero. rAF + one passive scroll listener + a CSS custom property.

## File Structure

```
src/lib/components/VelocityCurl.svelte   — component (sampler exported from module script)
src/lib/components/VelocityCurl.md       — this doc
src/lib/components/VelocityCurl.test.ts  — 6 sampler unit tests
src/routes/velocitycurl/+page.svelte     — demo (skew/rotateX playground)
```
