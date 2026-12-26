# CookieBanner

## What Does It Do? (Plain English)

**A small box at the bottom of the page that asks before you use cookies, and remembers the answer.**

People can say yes, say no, or open "Manage Preferences" and choose. The box then goes away, and doesn't ask that browser again.

**Think of it like:** a shopkeeper who asks once, and takes no for an answer.

**It asks the question, but it can't stop cookies by itself.** Start your analytics and adverts only after a yes. "Starting Your Analytics" shows how.

## How It Works (Pseudo-Code)

```
when the page opens:
  look for a saved answer
  if there is one: tell the page what it was
  if not: show the question

when somebody answers:
  hide the question
  save the answer in their browser
  tell the page
```

## The Core Concept: No Is as Easy as Yes

"Reject All" and "Accept All" are the same size, the same colour and side by side, and "No" doesn't take an extra step. Privacy rules in many countries ask for this, and it's good manners anywhere. If you change one button, change the other.

Analytics and Marketing start unticked, so nobody agrees by accident.

## Starting Your Analytics

`onchoose` is called with the answer, and again each time that person comes back:

```svelte
<script lang="ts">
  import CookieBanner from '#lib/components/CookieBanner.svelte';

  let analytics = $state(false);
</script>

<CookieBanner onchoose={(choice) => (analytics = choice.analytics)} />

{#if analytics}
  <p>This is where your analytics would go.</p>
{/if}
```

Put it in your site's layout, so it's on every page.

## Letting People Change Their Mind

They should be able to, at any time. Forget the answer, then draw the banner again. A new number inside `{#key}` does that:

```svelte
<script lang="ts">
  import CookieBanner from '#lib/components/CookieBanner.svelte';

  let asked = $state(0);

  function askAgain() {
    localStorage.removeItem('my-site-cookies');
    asked++;
  }
</script>

<button onclick={askAgain}>Cookie settings</button>

{#key asked}
  <CookieBanner storageKey="my-site-cookies" />
{/key}
```

## Colours and Words

It's ink with one gold, on light and dark pages alike. Set these on anything around it:

```css
:root {
  --cookies-background: #10151f;
  --cookies-text: #f4f1ea;
  --cookies-accent: #d9b45b;
}
```

The words on the buttons are the background colour, so choose an accent that stands out from it.

To change what it says, edit the file. Make sure the words are true for your site: if you don't show adverts, take Marketing out.

## Coming From the Old Version

`storageKey`, `onchoose` and `class` work as before, and answers people have already given still count. Only the look and the words have changed.

If your CSS reached inside it, `.cookie-banner` is now `.tfe-cookies`. `.btn` and the other everyday names have gone, as they clashed with other people's styles.

## State Flow Diagram

```
                    an answer is saved
 page opens ─────────────────────────────────► hidden
     │                                           ▲
     │ nothing saved                             │ Reject All, Accept All
     ▼                                           │ or Save Preferences
  asking ────────────────────────────────────────┘
```

## Props Reference

| Prop | Type | Default | What it does |
|---|---|---|---|
| `storageKey` | `string` | `'tfe-cookie-consent'` | The name the answer is saved under. |
| `onchoose` | `(choice: CookieChoice) => void` | — | Called with `{ essential, analytics, marketing }` when somebody answers, and again on each later visit. |
| `class` | `string` | — | Your own classes, for the box. |

## Edge Cases

| Situation | What happens |
|---|---|
| The browser blocks storage | It still asks, and goes away when answered. It asks again next visit. |
| The saved answer is damaged | It asks again. |
| Somebody ignores it | The page works as usual, and nothing counts as a yes. |
| The keyboard | It doesn't take the focus. People reach it in page order, so put it early in your page if they should meet it first. |
| A low screen, or a phone on its side | It scrolls inside itself. |
| No JavaScript | It doesn't show, and nothing is agreed to. |

## Dependencies

None beyond Svelte 5.

## File Structure

```
src/lib/components/CookieBanner.svelte       the component
src/lib/components/CookieBanner.md           this guide
src/lib/components/CookieBanner.test.ts      quick tests
src/routes/cookiebanner/+page.svelte         the demo
tests/cookiebanner.spec.ts                   tests in real browsers
```
