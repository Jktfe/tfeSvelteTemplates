# CookieBanner

## What Does It Do? (Plain English)
A compliant cookie consent banner that prompts the user to accept, reject, or manage their cookie preferences. It automatically stores their choices in `localStorage` and disappears when consent is given.

## How It Works (Pseudo-Code)
```js
On mount:
  if localStorage has consent data -> hide banner
  else -> show banner
On click "Accept All":
  save {essential: true, analytics: true, marketing: true} to localStorage
  hide banner
```

## State Flow Diagram
```mermaid
stateDiagram-v2
    [*] --> CheckStorage
    CheckStorage --> HideBanner : Found
    CheckStorage --> ShowBanner : Not Found
    ShowBanner --> Preferences : Manage Click
    Preferences --> Save : Save Click
    ShowBanner --> Save : Accept/Reject Click
    Save --> HideBanner
```

## Props Reference
- `storageKey` (`string`): The localStorage key. Default: `'tfe-cookie-consent'`.
- `class` (`string`): Additional classes.

## Edge Cases
- **Invalid Storage Data**: Gracefully catches JSON parse errors and shows the banner again if the stored data is corrupted.
- **Server-Side Rendering**: Uses `onMount` so `localStorage` is only accessed on the client.

## Dependencies
- None. Pure Svelte 5.

## File Structure
- `src/lib/components/CookieBanner.svelte`
- `src/lib/components/CookieBanner.md`
