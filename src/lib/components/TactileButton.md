# TactileButton

## What Does It Do? (Plain English)

Give a control the feel of a physical key. Its face sinks towards the shadow as you press, then springs back with a brief ripple across the label.

## How It Works (Pseudo-Code)

```
while the button is pressed, lower its face
when the browser sends a click, call the supplied function once
play the ripple on this button alone
skip the visual effects when reduced motion is on
```

## The Core Concept: One action, two effects

The browser turns a tap, a mouse click or a keyboard activation into a click event. Assistive technology can also send that event directly. Keeping the action in one click handler means a single press counts once.

CSS uses `:active` to lower the button face towards its base. On release the face springs back. An SVG filter briefly shifts pixels across the label. Each button has its own filter ID so its neighbours stay still.

## Recipes

Copy `TactileButton.svelte` into `src/lib/components/`. Try this in `src/routes/+page.svelte`.

```svelte
<script lang="ts">
	import TactileButton from '../lib/components/TactileButton.svelte'
	let claps = $state(0)
</script>

<TactileButton onclick={() => claps++} disabled={claps >= 3}>
	Clap
</TactileButton>
<p aria-live="polite">{claps} of 3 claps</p>
```

Try a tap, then focus the button and press Enter. After the third clap the button becomes disabled. The counter sits outside the button so the total stays visible.

## State Flow Diagram

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> Pressed : press
    Pressed --> Ready : release or leave
    Ready --> Disabled : limit reached
    Disabled --> Ready : enabled again
```

## Props Reference

| Prop | Type | Default | Purpose |
| --- | --- | --- | --- |
| `children` | Snippet | Required | Visible label between the tags. |
| `onclick` | function | None | Receives the native click event when activated. |
| `disabled` | boolean | `false` | Disables the native button. |
| `class` | string | Empty | Extra classes on the outer wrapper. |

## Edge Cases

- Use a short, descriptive label. Avoid nesting a link or another button inside it.
- The button uses `type="button"`, so it can sit inside a form without submitting it.
- A disabled button ignores clicks. Re-enable it by setting `disabled` to `false`.

## Dependencies

Svelte 5 with `$props.id()`, CSS and inline SVG. No extra packages.

## File Structure

- `src/lib/components/TactileButton.svelte` contains the component.
- `src/lib/components/TactileButton.md` contains this guide.
