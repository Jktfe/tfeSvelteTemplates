<script lang="ts">
	import { page } from '$app/state';
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import Sidebar from '$lib/components/Sidebar.svelte';

	const shell = catalogShellPropsForSlug('/sidebar')!;

	let { data } = $props();

	// The server reads a cookie, so the menu arrives the way you left it.
	let collapsed = $derived(data.menuFolded);
	$effect(() => {
		document.cookie = `sidebar-demo-folded=${collapsed ? 'yes' : 'no'}; path=/; max-age=31536000; SameSite=Lax`;
	});
	let phoneDemo: HTMLDivElement;
	const openPhoneMenu = () => phoneDemo.querySelector('dialog')!.showModal();

	// The front desk of a haunted hotel. The links only change the part after
	// the #, so you can click around without leaving this page.
	const links = [
		{ label: 'Tonight', href: '#tonight', icon: candle },
		{ label: 'Rooms', href: '#rooms', icon: bed },
		{ label: 'Guests', href: '#guests', icon: suitcase },
		{ label: 'Noises', href: '#noises', icon: bell },
		{
			label: 'Ghosts',
			icon: keyhole,
			links: [
				{ label: 'The Grey Lady', href: '#grey-lady' },
				{ label: 'Cellar knocker', href: '#knocker' }
			]
		}
	];

	// The lines of each picture, on a 48 by 48 square.
	const lines = {
		candle: 'M19 21h10v17H19ZM24 21v-4M24 17c-4-2-3-6 0-10 3 4 4 8 0 10ZM12 38h24M29 26c3 0 3 5 0 6',
		bed: 'M6 12v26M42 38V25a4 4 0 0 0-4-4H20v10M6 31h36M6 21c0-1 1-2 3-2h6c3 0 5 1 5 3v9',
		suitcase: 'M9 17h30a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V19a2 2 0 0 1 2-2ZM18 17v-4a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4M14 17v22M34 17v22',
		bell: 'M8 34h32M11 34c0-17 26-17 26 0M24 21v-4M20 17h8M12 38h24',
		keyhole: 'M24 8a9 9 0 0 1 5 16.5L33 40H15l4-15.5A9 9 0 0 1 24 8Z',
		moon: 'M31 8a17 17 0 1 0 9 24A15 15 0 0 1 31 8Z',
		stairs: 'M5 40v-8h9v-8h9v-8h9V8h11M5 40h38V8',
		door: 'M13 41V7h22v34M8 41h32M31 24v3M18 12h12v9H18Z'
	};

	const screens: Record<string, { title: string; picture: string; big: string; text: string }> = {
		'#tonight': { title: 'Tonight', picture: lines.moon, big: 'Full moon', text: 'And the night porter has called in sick. You’re it.' },
		'#rooms': { title: 'Rooms', picture: lines.bed, big: '12 of 13', text: 'Room 13 is free. Room 13 is always free.' },
		'#guests': { title: 'Guests', picture: lines.suitcase, big: '11', text: 'Room 4 would like fewer footsteps upstairs. There is no upstairs.' },
		'#noises': { title: 'Noises', picture: lines.bell, big: '3', text: 'The bell in room 13 has rung three times. Take nothing up.' },
		'#grey-lady': { title: 'The Grey Lady', picture: lines.stairs, big: 'Midnight', text: 'Due on the main stairs. Move the breakfast trays.' },
		'#knocker': { title: 'Cellar knocker', picture: lines.door, big: '40', text: 'Knocks since tea. Still nobody at the cellar door.' }
	};

	const current = $derived(page.url.hash in screens ? page.url.hash : '#tonight');
	const screen = $derived(screens[current]);

	const tortoise = [
		{ label: 'Lettuce', href: '#lettuce' },
		{ label: 'Naps', href: '#naps' },
		{ label: 'Races', href: '#races' }
	];

	const codeExplanation =
		'Sidebar is a <nav> that folds to a narrow strip, with a small word under each icon. Groups are native <details> elements, so the browser opens and closes them. On a phone the same links are in a native <dialog>, which keeps focus inside, closes on Esc and gives focus back to the menu button.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

{#snippet picture(d: string)}
	<svg viewBox="0 0 48 48" aria-hidden="true"><path {d} /></svg>
{/snippet}
{#snippet candle()}{@render picture(lines.candle)}{/snippet}
{#snippet bed()}{@render picture(lines.bed)}{/snippet}
{#snippet suitcase()}{@render picture(lines.suitcase)}{/snippet}
{#snippet bell()}{@render picture(lines.bell)}{/snippet}
{#snippet keyhole()}{@render picture(lines.keyhole)}{/snippet}

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'A11y', 'Native dialog', 'Navigation']} {codeExplanation}>
	{#snippet demo()}
		<div class="sbd">
			<section>
				<h4>The front desk of a haunted hotel</h4>
				<p>
					Click around, then fold the sidebar with the arrow. Press Ghosts to unfold it at that
					group. Reload the page and it arrives how you left it.
				</p>
				<div class="sbd-app sbd-hotel" data-theme="dark" data-testid="app">
					<Sidebar {links} activeHref={current} title="Hotel Gloom" bind:collapsed />
					<div class="sbd-screen" aria-live="polite">
						{@render picture(screen.picture)}
						<h5>{screen.title}</h5>
						<strong>{screen.big}</strong>
						<p>{screen.text}</p>
					</div>
				</div>
				<p>Folded: <code>{collapsed}</code></p>
			</section>

			<section>
				<h4>On a phone</h4>
				<p>Up to 640px wide, the sidebar becomes a menu button. Here is that menu, on any screen.</p>
				<button type="button" class="sbd-open" onclick={openPhoneMenu}>Open the phone menu</button>
			</section>

			<section>
				<h4>Your colours, already folded</h4>
				<p>Change a few <code>--sb-*</code> colours. A link with no icon shows its first letter.</p>
				<div class="sbd-app sbd-paper" data-theme="light">
					<Sidebar links={tortoise} activeHref="#races" title="Tortoise" collapsed />
					<div class="sbd-screen">
						<img src={asset('/img/photos/tortoise.webp')} alt="A big tortoise, walking towards you" />
						<p>Set off at nine. Should be here by the weekend.</p>
					</div>
				</div>
			</section>
		</div>

		<!-- Only its phone menu is used here, so its own sidebar is hidden. -->
		<div class="sbd-only-menu" bind:this={phoneDemo}>
			<Sidebar {links} activeHref={current} title="Phone menu" />
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>links</code></td>
					<td><code>SidebarItem[]</code></td>
					<td><code>required</code></td>
					<td>Use the same list as Navbar. Each entry has a label and either an address or a group of links. Icons are optional.</td>
				</tr>
				<tr>
					<td><code>activeHref</code></td>
					<td><code>string</code></td>
					<td><code>''</code></td>
					<td>The page you are on now, usually <code>page.url.pathname</code>.</td>
				</tr>
				<tr>
					<td><code>title</code></td>
					<td><code>string</code></td>
					<td><code>'Menu'</code></td>
					<td>The heading, and the menu’s name for screen readers.</td>
				</tr>
				<tr>
					<td><code>collapsed</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Bindable. Folds the sidebar to a narrow strip.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.sbd {
		display: grid;
		gap: 2.5rem;
	}

	.sbd h4 {
		margin: 0 0 0.35rem;
		color: var(--fg-1);
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
	}

	.sbd section > p {
		margin: 0 0 1rem;
		color: var(--fg-2);
		font-size: 0.9rem;
	}

	.sbd-app {
		height: 26rem;
		margin-bottom: 1rem;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 14px;
		background: var(--surface);
	}

	.sbd-screen {
		display: grid;
		flex: 1;
		place-content: center;
		padding: 1rem;
		text-align: center;
		text-wrap: balance;
	}

	.sbd-screen h5 {
		margin: 0;
		font-size: 0.9rem;
		font-weight: 500;
	}

	.sbd-screen strong {
		font: 400 2.75rem/1.2 Georgia, serif;
	}
	.sbd-screen img {
		width: min(24rem, 100%);
		margin: 0 auto 0.75rem;
	}

	svg {
		width: 1.5rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.4; /* A little thicker, as these are drawn so small. */
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.sbd-screen svg {
		width: 8rem;
		margin: 0 auto 1rem;
		stroke: #d9b45b;
		stroke-width: 0.8;
	}

	.sbd-screen p {
		margin: 0.25rem 0 0;
		font-size: 0.9rem;
	}

	.sbd-open {
		min-height: 44px;
		padding: 0.6rem 1.1rem;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		font-size: 0.9rem;
		cursor: pointer;
	}

	.sbd-only-menu > :global(nav.rail),
	.sbd-only-menu > :global(.menu-button) {
		display: none;
	}

	.sbd-hotel {
		--sb-bg: #10151f;
		--sb-fg: #f4f1ea;
		--sb-border: #d9b45b40;
		--sb-accent: #d9b45b;
		border-color: #10151f;
		background: #10151f;
		color: #f4f1ea;
	}
	.sbd-paper {
		--sb-bg: #fbf7ee;
		--sb-fg: #10151f;
		--sb-border: #a87b2d59;
		--sb-accent: #8a6a1c;
		background: #fbf7ee;
		color: #10151f;
	}

	@media (min-width: 641px) {
		.sbd-app {
			display: flex;
		}
	}
</style>
