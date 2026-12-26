# NotificationCentre

## What Does It Do? (Plain English)

The bell tells you how many messages you haven’t read. Opening it leaves them unread. Press a message to mark it read, or press × to remove it. Long messages wrap in full. Only the list scrolls, so the controls stay in reach.

When a message arrives, the bell count updates and a polite announcement gives the number of arrivals and the first title. The rows stay put. Press **Show new** or reopen the bell to catch up. **Mark all as read** applies only to the messages already in the tray.

## How It Works (Pseudo-Code)

```
On open or Show new
  Remember the current IDs
  Sort those messages newest first
  Group them by the reader’s local day
  Focus the first message or the empty panel
On read or dismissal
  Replace the array and call onChange only if something changed
```

## Local time

Supply timestamps with a Z or an explicit offset. The browser compares each message with the current date in the reader’s time zone when it opens the list. A server in New York can send a page to London without choosing the reader’s day. Times and dates use the reader’s locale. Today’s messages show the local time. Older ones include the date and year.

The bell checks the date each time you open it. If you leave it open past midnight, reopen it to refresh the headings. Use `now` only when you want a fixed reference date, for instance in a test.

## State Flow Diagram

```
Bell → open tray → press a message → unread count falls
                 → new arrival → Show new → updated tray
                 → Escape → focus returns to bell
```

Tab reaches each action. Up and Down move between messages, Home and End jump to the first and last. Removing a focused row moves focus to a neighbour or the empty panel.

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `notifications` | `NotificationItem[]` | `[]` | Give each item a unique, stable string ID. Use `bind:notifications` to keep changes in the parent. |
| `now` | `string` | Reader’s clock | Optional ISO timestamp that sets the reference day. |
| `label` | `string` | `'Notifications'` | Name for the bell and panel. The bell also says how many are unread, even above 99. |
| `allowDismiss` | `boolean` | `true` | Show a remove button on each message. |
| `onChange` | `(items: NotificationItem[]) => void` | Unset | Receives the new list after a read or dismissal. |

Use `bind:notifications` to keep the current list in the parent. Add `onChange` when you need to save the reader’s actions to a server. It ignores incoming updates from the parent, so a new message won’t trigger a write back.

Each item needs `id`, `title`, `timestamp` and a boolean `read`. Add `body` for the message and `icon` for one or two letters beside it, such as someone's initials.

## Moving From the Old Version

You can now leave out `now`. Pressing a message already marked read no longer calls `onChange`. Clock times replace relative ages. Look up the panel by its named region and the actions by their button names.

## Edge Cases

An empty list shows “You’re all caught up”. Above 99 unread messages, the badge says 99+ and the bell’s accessible name keeps the full count. An invalid timestamp leaves the time blank. If someone holds Enter on the bell a moment too long, the first message stays unread. Inside a Drawer or another dialog, Escape shuts only the list. WebKit, which Safari is built on, would shut both, even with a plain popover in a plain `<dialog>`, so we close the list ourselves. If a dialog opens on top of the list, WebKit shuts the list without telling us, so screen readers may still hear the bell as open until it's next used. Keep IDs unique even when several messages have the same title.

## Dependencies

Svelte 5 only. JavaScript builds the list when you open it. The native popover escapes clipped parents. CSS anchors place it by the bell when space permits. Without anchors it opens as a bottom tray. Requires native popovers and CSS `light-dark()`. Reduced motion skips the entrance animation.

## File Structure

```
src/lib/components/NotificationCentre.svelte
src/lib/components/NotificationCentre.test.ts
src/routes/notificationcentre/+page.svelte
tests/notificationcentre.spec.ts
```
