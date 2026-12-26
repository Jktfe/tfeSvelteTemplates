<!-- Bind notifications to open a grouped inbox. Svelte 5 only. -->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { on } from 'svelte/events';

	interface NotificationItem {
		id: string;
		title: string;
		body?: string;
		timestamp: string; // ISO 8601
		read: boolean;
		icon?: string; // One or two letters, such as someone's initials
	}

	interface Props {
		notifications?: NotificationItem[];
		/** Optional fixed date for demos and tests. */
		now?: string;
		label?: string;
		allowDismiss?: boolean;
		onChange?: (items: NotificationItem[]) => void;
	}

	let {
		notifications = $bindable([]),
		now,
		label = 'Notifications',
		allowDismiss = true,
		onChange
	}: Props = $props();

	const uid = $props.id();
	const panelId = `nc-${uid}`;
	const anchor = `--${panelId}`;
	// Hold new arrivals back until the reader asks for them. Only IDs are frozen.
	let visible = $state.raw<Set<string> | null>(null);
	const open = $derived(visible !== null);
	let trigger: HTMLButtonElement;
	let panel: HTMLDivElement;

	const unreadCount = $derived(notifications.filter((n) => !n.read).length);

	const clock = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });
	const dated = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	const ids = $derived(new Set(notifications.map(item => item.id)));
	const pending = $derived(visible ? notifications.filter(item => !visible?.has(item.id)) : []);
	const hasUnread = $derived(notifications.some(item => !item.read && visible?.has(item.id)));

	// Announce changes once, without making the whole list a live region.
	let previous: Set<string> | undefined;
	let announcement = $state('');
	$effect(() => {
		const arrivals = previous ? notifications.filter(item => !previous?.has(item.id)) : [];
		const count = unreadCount;
		const latest = arrivals.length ? `${arrivals.length} new. ${arrivals[0].title}. ` : '';
		if (previous) announcement = latest + `${count} unread notifications`;
		previous = ids;
	});

	// Build the list on opening so the browser decides where midnight falls.
	const groups = $derived.by(() => {
		if (!visible) return [];
		const day = new Date(now ?? Date.now()).toDateString();
		const rows = notifications.filter(item => visible?.has(item.id)).map(item => {
			const date = new Date(item.timestamp);
			const today = date.toDateString() === day;
			const time = Number.isNaN(+date) ? '' : (today ? clock : dated).format(date);
			return { ...item, today, time, stamp: +date };
		}).sort((a, b) => b.stamp - a.stamp);
		return [
			{ id: 'today', heading: 'Today', items: rows.filter(row => row.today) },
			{ id: 'earlier', heading: 'Earlier', items: rows.filter(row => !row.today) }
		];
	});

	function markRead(id?: string) {
		if (id === undefined && panel.contains(document.activeElement)) focusItem(0);
		notifications = notifications.map(item =>
			!item.read && visible?.has(item.id) && (id === undefined || id === item.id)
				? { ...item, read: true } : item
		);
		onChange?.(notifications);
	}

	function dismiss(id: string, button: EventTarget | null) {
		// Move focus only when the button the user focused is about to disappear.
		if (button === document.activeElement && button instanceof Element) {
			const row = button.closest('.nc-item');
			const items = itemButtons();
			const index = items.findIndex((item) => row?.contains(item));
			(items[index + 1] ?? items[index - 1] ?? panel).focus();
		}
		notifications = notifications.filter((n) => n.id !== id);
		onChange?.(notifications);
	}

	function itemButtons() {
		return Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-nc-item]'));
	}

	function focusItem(index: number, items = itemButtons()) {
		const item = items[(index + items.length) % items.length];
		(item ?? panel).focus();
		if (item && item.offsetHeight > panel.querySelector('.nc-scroll')!.clientHeight) item.scrollIntoView({ block: 'start' });
	}

	async function showMessages() {
		visible = ids;
		await tick();
		if (open) focusItem(0);
	}

	function syncPopover(event: ToggleEvent) {
		if (event.newState === 'open') return showMessages();
		visible = null;
		// Never steal focus from an outside control the user chose.
		if (document.activeElement === document.body || panel.contains(document.activeElement)) trigger.focus();
	}

	onMount(() => {
		if (typeof panel.togglePopover === 'function' && panel.matches(':popover-open')) showMessages();
		return on(panel, 'keydown', handleKeydown);
	});

	/** The browser would do this for us, but WebKit then shuts a dialog around the list as well (seen in 2026).
	    It's on the window because the list can still be open when the keyboard has moved on. And it asks the
	    browser if the list is showing, as WebKit doesn't tell us when a dialog opens on top and shuts it. */
	function shutOnEscape(event: KeyboardEvent) {
		if (event.key !== 'Escape' || event.defaultPrevented) return;
		if (!panel.hidePopover || !panel.matches(':popover-open')) return;
		event.preventDefault();
		panel.hidePopover();
	}

	function handleKeydown(event: KeyboardEvent) {
		const { key } = event;
		// Opening puts the keyboard on the first message. A held Enter would mark it as read before anybody has read it.
		if (key === 'Enter' && event.repeat) event.preventDefault();
		if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) return;
		const items = itemButtons();
		const index = items.findIndex(item => item === document.activeElement);
		const next = key === 'Home' ? 0 : key === 'End' ? -1 :
			key === 'ArrowDown' ? index + 1 : index < 0 ? -1 : index - 1;
		event.preventDefault();
		focusItem(next, items);
	}
</script>

<svelte:window onkeydown={shutOnEscape} />

<div class="nc">
	<button
		bind:this={trigger}
		type="button"
		class="nc-trigger"
		style:anchor-name={anchor}
		popovertarget={panelId}
		aria-controls={panelId}
		aria-expanded={open}
		aria-label={`${label}, ${unreadCount > 0 ? unreadCount : 'no'} unread`}
	>
		<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none">
			<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9ZM13.7 21a2 2 0 0 1-3.4 0"
				stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
		</svg>
		{#if unreadCount > 0}
			<span class="nc-badge" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>
		{/if}
	</button>

	<span class="nc-sr-only" role="status">{announcement}</span>

	<div
		bind:this={panel}
		id={panelId}
		class={['nc-panel', { open }]}
		popover="auto"
		style:position-anchor={anchor}
		role="region"
		aria-label={label}
		tabindex="-1"
		ontoggle={syncPopover}
	>
		<div class="nc-head">
			<!-- Reserve the same space for both labels, even with enlarged text. -->
			<span class="nc-title" style:visibility={pending.length ? 'hidden' : 'visible'}>{label}</span>
			<button type="button" class="nc-mark-all nc-show" onclick={showMessages}
				style:visibility={pending.length ? 'visible' : 'hidden'}>Show {pending.length} new</button>
			<button
				type="button"
				class="nc-mark-all"
				onclick={() => markRead()}
				disabled={!hasUnread}
			>
				Mark all as read
			</button>
		</div>

		<!-- Scroll the groups, not the header, so focus can never land underneath it. -->
		<div class="nc-scroll">
			{#if !open}
				<p class="nc-empty">Loading messages…</p>
			{:else if !groups.some(group => group.items.length)}
				<p class="nc-empty">You're all caught up</p>
			{:else}
				{#each groups.filter((group) => group.items.length) as group (group.id)}
					<h3 class="nc-group-head" id={`${panelId}-${group.id}`}>{group.heading}</h3>
					<!-- Safari needs the explicit list role when CSS removes the markers. -->
					<ul class="nc-group" role="list" aria-labelledby={`${panelId}-${group.id}`}>
						{#each group.items as item (item.id)}
							<li class={['nc-item', { 'nc-unread': !item.read }]}>
								<button
									type="button"
									class="nc-item-main"
									data-nc-item
									onclick={() => !item.read && markRead(item.id)}
								>
									<span class="nc-dot" aria-hidden="true"></span>
									{#if item.icon}
										<span class="nc-icon" aria-hidden="true">{item.icon}</span>
									{/if}
									<span class="nc-body">
										<span class="nc-item-title">{item.title}</span>
										{#if !item.read}<span class="nc-sr-only">unread</span>{/if}
										{#if item.body}
											<span class="nc-item-text">{item.body}</span>
										{/if}
										<time class="nc-time" datetime={item.timestamp}>{item.time}</time>
									</span>
								</button>
								{#if allowDismiss}
									<button
										type="button"
										class="nc-dismiss"
										aria-label={`Dismiss ${item.title}`}
										onclick={(event) => dismiss(item.id, event.currentTarget)}
									>
										<span aria-hidden="true" style="font-size: 1.2rem">×</span>
									</button>
								{/if}
							</li>
						{/each}
					</ul>
				{/each}
			{/if}
		</div>
	</div>
</div>

<style>
	.nc {
		position: relative;
		display: inline-block;
		min-width: 0;
		max-width: 100%;
		color-scheme: light dark;
		--nc-bg: light-dark(#fff, #1c1c22);
		--nc-fg: light-dark(#1a1a1a, #f4f4f5);
		--nc-muted: light-dark(#545c69, #a5aab5);
		--nc-border: light-dark(#d5d9de, #45454f);
		--nc-hover: light-dark(#f3f4f6, #2a2a32);
		--nc-accent: light-dark(#2456ba, #86baff);
		--nc-shadow: 0 10px 30px light-dark(#0002, #0008);
	}

	:global([data-theme='light']) .nc { color-scheme: light; }
	:global([data-theme='dark']) .nc { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .nc { color-scheme: light; }

	button {
		cursor: pointer;
		border: none;
		background: none;
	}
	.nc-trigger, .nc-dismiss {
		display: inline-grid;
		place-items: center;
		width: 44px;
		height: 44px;
	}
	.nc-trigger {
		position: relative;
		border-radius: 50%;
		border: 1px solid var(--nc-border);
		background: var(--nc-bg);
		color: var(--nc-fg);
	}
	@media (hover: hover) {
		.nc-trigger:hover, .nc-item:hover, .nc-mark-all:hover:not(:disabled) { background: var(--nc-hover); }
		.nc-dismiss:hover { background: var(--nc-border); color: var(--nc-fg); }
	}
	.nc-trigger:focus-visible, .nc-mark-all:focus-visible, .nc-dismiss:focus-visible {
		outline: 2px solid var(--nc-accent);
		outline-offset: 2px;
	}
	.nc-panel:focus-visible, .nc-item-main:focus-visible {
		outline: 2px solid var(--nc-accent);
		outline-offset: -2px;
	}

	.nc-badge {
		position: absolute;
		top: -2px;
		right: -2px;
		min-width: 18px;
		height: 18px;
		padding: 0 4px;
		border-radius: 9px;
		background: #b91c1c;
		color: #fff;
		font-size: 0.68rem;
		font-weight: 700;
		line-height: 18px;
		text-align: center;
		box-sizing: border-box;
	}

	.nc-panel {
		display: none;
		flex-direction: column;
		box-sizing: border-box;
		position: fixed;
		inset: auto 8px 8px;
		width: min(340px, calc(100vw - 16px));
		max-height: min(420px, 75vh);
		margin: 0 auto;
		padding: 0;
		overflow: hidden;
		background: var(--nc-bg);
		color: var(--nc-fg);
		border: 1px solid var(--nc-border);
		border-radius: 12px;
		box-shadow: var(--nc-shadow);
	}

	.nc-panel:popover-open { display: flex; }

	/* Use the bottom tray unless the browser can position the inbox by the bell. */
	@supports (top: anchor(bottom)) and (position-try-fallbacks: flip-block) {
		.nc-panel {
			inset: anchor(bottom) anchor(right) auto auto;
			margin: 8px 0;
			position-try-fallbacks: flip-inline, flip-block, flip-block flip-inline, --tfe-nc-tray;
			position-visibility: always;
		}
	}

	/* If the inbox cannot fit beside the bell, keep it in reach. */
	@position-try --tfe-nc-tray {
		inset: auto 8px 8px;
		margin: 0 auto;
	}

	.nc-head {
		display: grid;
		grid-template-columns: 1fr 1fr;
		flex: none;
		overflow-wrap: anywhere;
		column-gap: 8px;
		align-items: center;
		padding: 12px 14px;
		border-bottom: 1px solid var(--nc-border);
	}
	.nc-title, .nc-show { grid-area: 1 / 1; min-width: 0; }
	.nc-show { padding-inline: 0; text-align: left; }
	.nc-title { font-weight: 700; font-size: 0.95rem; }
	.nc-mark-all {
		line-height: 1.25;
		min-height: 44px;
		color: var(--nc-accent);
		font-size: 0.8rem;
		font-weight: 600;
		padding: 4px 6px;
		border-radius: 6px;
	}
	.nc-mark-all:disabled { color: var(--nc-muted); cursor: default; }

	.nc-scroll { min-height: 0; overflow: auto; }

	.nc-group { list-style: none; margin: 0; padding: 0; }
	.nc-group-head {
		margin: 0;
		padding: 8px 14px 4px;
		font-size: 0.7rem;
		font-weight: 700;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--nc-muted);
	}

	.nc-item { display: flex; }

	.nc-item-main {
		flex: 1;
		min-height: 44px;
		min-width: 0;
		display: flex;
		gap: 10px;
		align-items: flex-start;
		padding: 10px 8px 10px 14px;
		color: inherit;
		text-align: left;
		font: inherit;
	}

	.nc-dot {
		flex: 0 0 auto;
		width: 8px;
		height: 8px;
		margin-top: 6px;
		border-radius: 50%;
		background: transparent;
	}
	.nc-unread .nc-dot { background: var(--nc-accent); }
	.nc-icon { flex: none; font-size: 1.05rem; line-height: 1.3; }

	.nc-body {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.nc-item-title { font-size: 0.88rem; font-weight: 600; }
	.nc-unread .nc-item-title { font-weight: 700; }
	.nc-item-text { font-size: 0.85rem; line-height: 1.45; color: var(--nc-muted); white-space: pre-wrap; }
	.nc-time { font-size: 0.72rem; color: var(--nc-muted); margin-top: 2px; }

	.nc-dismiss {
		flex: none;
		align-self: flex-start;
		margin-inline-end: 8px;
		color: var(--nc-muted);
		border-radius: 6px;
	}
	.nc-empty {
		margin: 0;
		padding: 36px 16px;
		color: var(--nc-muted);
		font-size: 0.88rem;
		text-align: center;
	}

	.nc-sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	@media (prefers-reduced-motion: no-preference) {
		.nc-panel.open { animation: nc-in 160ms ease; }
		@keyframes nc-in { from { opacity: 0; } }
	}
</style>
