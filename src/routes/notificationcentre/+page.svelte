<script lang="ts">
	import { onMount } from 'svelte';
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import NotificationCentre from '$lib/components/NotificationCentre.svelte';

	const shell = catalogShellPropsForSlug('/notificationcentre')!;

	const NOW = '2026-06-06T12:00:00Z';

	const messages = [
		{ id: '1', title: 'Dad · Tea', body: 'The kettle’s on. Who’s having one?', timestamp: '2026-06-06T11:42:00Z', read: false },
		{ id: '2', title: 'Mum · Still waiting', body: 'Dad, we’ve counted nineteen things you packed for two nights at the seaside. Is one of them the spare key to the toolbox?', timestamp: '2026-06-06T09:10:00Z', read: false },
		{ id: '3', title: 'Dad · Weather', body: 'Good news. The rain stops on Thursday. Bad news. It’s next Thursday.', timestamp: '2026-06-03T08:00:00Z', read: true },
		{ id: '4', title: 'Mum · Packing', body: 'Has anyone seen the toolbox key?', timestamp: '2026-06-01T16:30:00Z', read: true }
	];

	let live = $state([...messages]);
	let ready = $state(false);
	let reply: ReturnType<typeof setTimeout>;
	let asked = $state(false);
	onMount(() => {
		ready = true;
		return () => clearTimeout(reply);
	});

	function askDad() {
		asked = true;
		reply = setTimeout(() => {
			live = [{
				id: '5', title: 'Dad · Update', body: 'Found it! The other flip-flop. Both accounted for.',
				timestamp: NOW, read: false
			}, ...live];
		}, 4000);
	}

	function reset() {
		clearTimeout(reply);
		asked = false;
		live = [...messages];
	}

	const liveUnread = $derived(live.filter((n) => !n.read).length);

	const codeExplanation =
		'The bell counts unread messages. Press a message to mark it read, or × to remove it. New arrivals wait behind “Show new” so nothing moves under your finger.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'A11y', 'Native popover', 'Anchor positioning', 'Zero-deps']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="ncd">
			<section class="ncd-section ncd-seaside" style:--photo="url({asset('/img/cardstack/ocean-waves.webp')})">
				<h3>The family chat · Where’s the toolbox key?</h3>
				<p class="ncd-hint">Dad has replied to everything except the question. Ask again, then open the bell. Give him four seconds.</p>
				<div class="ncd-bar">
					<NotificationCentre bind:notifications={live} now={NOW} />
					<button type="button" class="ncd-reset" onclick={askDad} disabled={asked || !ready}>
						Ask Dad
					</button>
					<button type="button" class="ncd-reset" disabled={!ready} onclick={reset}>
						Reset demo
					</button>
				</div>
				<p class="ncd-state">
					Unread: <code>{liveUnread}</code> · Total: <code>{live.length}</code>
				</p>
			</section>

			<section class="ncd-section">
				<h3>A moment of peace</h3>
				<p class="ncd-hint">Dad has put his phone down.</p>
				<div class="ncd-bar">
					<NotificationCentre now={NOW} label="Alerts" />
				</div>
			</section>

			<section class="ncd-section">
				<h3>The family archive</h3>
				<p class="ncd-hint">
					You can mark these as read. Mum won’t let you delete the evidence.
				</p>
				<div class="ncd-bar ncd-clipped">
					<NotificationCentre notifications={messages} now={NOW} allowDismiss={false} label="Feed" />
				</div>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr>
					<th>Prop</th>
					<th>Type</th>
					<th>Default</th>
					<th>Description</th>
				</tr>
			</thead>
			<tbody>
				<tr>
					<td><code>notifications</code></td>
					<td><code>NotificationItem[]</code> (bindable)</td>
					<td><code>[]</code></td>
					<td>The inbox list: <code>&#123; id, title, body?, timestamp, read, icon? &#125;</code>.</td>
				</tr>
				<tr>
					<td><code>now</code></td>
					<td><code>string</code> (ISO 8601)</td>
					<td>Reader’s clock</td>
					<td>The date that counts as Today in the reader’s time zone.</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>'Notifications'</code></td>
					<td>Accessible name for the trigger and panel.</td>
				</tr>
				<tr>
					<td><code>allowDismiss</code></td>
					<td><code>boolean</code></td>
					<td><code>true</code></td>
					<td>Show a × button to remove each item from the list.</td>
				</tr>
				<tr>
					<td><code>onChange</code></td>
					<td><code>(items) =&gt; void</code></td>
					<td><code>undefined</code></td>
					<td>Save a read or dismissal without saving incoming messages again.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.ncd {
		display: flex;
		flex-direction: column;
		gap: 2rem;
	}
	.ncd-section {
		padding: 1.25rem;
		border: 1px solid var(--cp-border, #e5e7eb);
		border-radius: 12px;
	}
	.ncd-section h3 {
		margin: 0 0 0.35rem;
		font-size: 1rem;
	}
	/* Two nights at the seaside. It's dark enough under the words, wherever the photo is bright. */
	.ncd-seaside {
		display: flex;
		flex-direction: column;
		justify-content: end;
		min-height: 24rem;
		border: 0;
		background: linear-gradient(rgb(16 21 31 / 0.15), rgb(16 21 31 / 0.88) 55%), var(--photo) center / cover #10151f;
		color: #f4f1ea;
	}
	.ncd-seaside h3 {
		font: 400 clamp(1.6rem, 5vw, 2.25rem) / 1.15 Georgia, serif;
		text-transform: none;
	}
	.ncd-seaside .ncd-hint { opacity: 1; font-size: 1rem; }
	.ncd-seaside .ncd-reset { border-color: currentColor; }

	.ncd-hint {
		margin: 0 0 1rem;
		font-size: 0.85rem;
		opacity: 0.75;
	}
	.ncd-bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
		min-height: 48px;
	}
	.ncd-clipped { overflow: clip; padding: 4px; }
	.ncd-reset {
		min-height: 44px;
		padding: 0.4rem 0.8rem;
		border: 1px solid var(--cp-border, #e5e7eb);
		border-radius: 8px;
		background: transparent;
		color: inherit;
		font-size: 0.82rem;
		cursor: pointer;
	}
	.ncd-reset:disabled { opacity: 0.65; cursor: default; }
	@media (hover: hover) { .ncd-reset:enabled:hover { background: #80808020; } }
	.ncd-reset:focus-visible {
		outline: 2px solid #2563eb;
		outline-offset: 2px;
	}
	.ncd-state {
		margin: 1rem 0 0;
		font-size: 0.85rem;
	}
	.ncd-state code {
		padding: 0.1rem 0.35rem;
		border-radius: 5px;
		background: rgba(127, 127, 127, 0.15);
		font-size: 0.8rem;
	}
</style>
