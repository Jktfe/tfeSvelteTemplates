# FollowTheLeader

## What Does It Do? (Plain English)

A duck follows your hand round a section of your page, and her ducklings hurry along behind her. When you stop, they line up. When you go the other way, they all turn round.

Wrap it round any section. Your links, buttons and words still work, even with a duck standing on them:

```svelte
<FollowTheLeader followers={[duck, duckling, duckling]}>
	<section>…</section>
</FollowTheLeader>
```

`duck` and `duckling` are snippets that draw them, facing left. A drawing or picture takes the same room as a letter, so words work too.

They don't have to be ducks. Try sheep, a train, or ants with somebody's cake.

## How It Works (Pseudo-Code)

```
when the hand moves:
    note where it is, and which way it went

for each follower:
    its spot = where the hand is, minus its place in the line
    CSS slides it there, a bit slower than the one in front
```

## CSS Animation Strategy

Every follower sets off at the same moment. The line comes from one number: how long each takes to arrive.

```css
transition: translate calc(0.25s + var(--place) * 0.14s);
```

The leader takes a quarter of a second, and each one behind takes a little longer. Your hand keeps moving, so the slow ones are always further back.

The script never moves anybody, and nothing runs while your hand is still.

## The One Who's Always Late

`late` gives the last one a wait before it sets off:

```css
.tfe-late .tfe-follower:last-child { --wait: 0.6s; }
```

Every time your hand moves, that wait starts again. So it stands there looking the other way, and then runs to catch up when you stop.

## Your Own Pictures, and Emoji That Look Right

A follower can be words, or a snippet that draws it. A drawing or a picture takes the same room as a letter, and grows with the leader:

```svelte
{#snippet duck()}
	<img src="/duck.svg" alt="" />
{/snippet}

<FollowTheLeader followers={[duck, duck, duck]}>…</FollowTheLeader>
```

We turn everybody round to walk right, so draw them facing left. Emoji work too, but they look different on different computers, and a car might drive backwards on somebody else's.

If yours look right instead of left, take out the `* -1`:

```css
scale: var(--way) 1;
```

## Coming From ShapeTrailHero

| ShapeTrailHero | Here |
| --- | --- |
| The words on it | Gone. Wrap this round your own section. |
| `density` | How many you put in `followers`. |
| `palette`, and the circles, squares and triangles | Gone. Choose your own drawings. |
| Pressing it to hold the shapes in a grid | Gone. |
| `ariaLabel`, `class` | Gone. It's only decoration, and your section keeps its own. |
| GSAP and `gsapMotion.ts` | Not needed. |

## State Flow Diagram

```
 waiting in a row ──► following ◄──► lined up behind the leader
  at the bottom        hand moves     hand stops, or leaves
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | — | What they follow you round. Leave some room at the bottom, where they wait. |
| `followers` | `(string \| Snippet)[]` | — | Who follows, starting with the leader: snippets that draw them, or words. Draw them facing left. |
| `late` | `boolean` | `false` | The last one doesn't set off until you stop. |

One CSS variable changes the look. Set it on whatever this is inside:

| Variable | Default | Description |
| --- | --- | --- |
| `--follower-size` | `2rem` | How big they are. The leader is a bit bigger. |

## Edge Cases

| Situation | What happens |
| --- | --- |
| There's a link or button under a duck | It works. Presses go straight through. |
| Somebody uses a touch screen | They run to wherever you tap. Swiping scrolls the page as usual. |
| Somebody uses a keyboard | They wait in a row at the bottom. Tab goes through your own links and buttons. |
| Somebody uses a screen reader | It skips them. |
| Someone has asked for less motion | They stay in their row at the bottom. |
| JavaScript is off | They stay in their row at the bottom. |
| The hand leaves the section | They wait where they were. |
| The page scrolls under a still hand | They stay put, and set off again when the hand moves. |
| The section is inside something that's been scaled or turned | They go to the wrong place, so don't use it there. |
| The line is too long for the section | The ones at the back huddle at the edge. |
| They're in front of your words | They walk just under your hand, so you can read what you're pointing at. |
| A drawing or emoji looks to the right | It walks backwards. Draw it facing left, or see "Your Own Pictures" above. |

## Dependencies

None.

## File Structure

```
src/lib/components/FollowTheLeader.svelte     the component
src/lib/components/FollowTheLeader.md         this guide
src/lib/components/FollowTheLeader.test.ts    checks what's on the page
tests/followtheleader.spec.ts                 checks it in real browsers
```
