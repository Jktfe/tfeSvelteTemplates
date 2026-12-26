<script lang="ts">
	import { mirrorTheme } from '$lib/mirrorTheme';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/navbar')!;

	const screens = ['Laptop', 'Phone'];
	let screen = $state('Laptop');

	const codeExplanation =
		'The links are always in the bar, so Svelte can measure them. If they need more room than there is, they’re hidden and the menu button appears. The menu is a native <dialog>, which looks after the keyboard, Escape and going back to the button.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Navigation', 'Menu', 'Responsive']} {codeExplanation}>
	{#snippet demo()}
		<section class="nav-section">
			<h4>The website of a very small village</h4>
			<p class="nav-hint">
				Have a look round. The page you’re on is always marked. The goose and the council are groups, so they’re in the
				menu.
			</p>
			<div class="nav-sizes">
				<p class="nav-hint">Choose Phone, and the other links will join them.</p>
				{#each screens as name (name)}
					<button type="button" aria-pressed={screen === name} onclick={() => (screen = name)}>{name}</button>
				{/each}
			</div>
			<div class={['nav-screen', screen.toLowerCase()]}>
				<iframe {@attach mirrorTheme} src="/navbar/sandbox" title="The Nether Wobbling website" loading="lazy"></iframe>
			</div>
		</section>

		<section class="nav-section">
			<h4>This website</h4>
			<p class="nav-hint">
				The bar at the top of this page is the same component. The search, theme and GitHub buttons are ours, and go
				between <code>&lt;Navbar&gt;</code> and <code>&lt;/Navbar&gt;</code>. You can read how in
				<a href="https://github.com/Jktfe/tfeSvelteTemplates/blob/main/src/routes/SiteHeader.svelte">SiteHeader.svelte</a>.
			</p>
		</section>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>name</code></td><td><code>string</code></td><td>required</td><td>The name of your site. It links to your home page.</td></tr>
				<tr><td><code>links</code></td><td><code>NavItem[]</code></td><td>required</td><td>Your links. Give each a <code>label</code>, and an <code>href</code> or some <code>links</code> of its own.</td></tr>
				<tr><td><code>current</code></td><td><code>string</code></td><td><code>''</code></td><td>The page people are on, such as <code>'/about'</code>. Its link is marked.</td></tr>
				<tr><td><code>logo</code></td><td><code>Snippet</code></td><td>none</td><td>A picture to go before the name.</td></tr>
				<tr><td><code>home</code></td><td><code>string</code></td><td><code>'/'</code></td><td>Where your home page is.</td></tr>
				<tr><td><code>children</code></td><td><code>Snippet</code></td><td>none</td><td>Anything else for the bar, such as a search button.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.nav-section + .nav-section {
		margin-top: 2rem;
	}
	h4 {
		margin: 0 0 0.25rem;
		font-weight: 700;
	}
	.nav-hint {
		margin: 0 0 1rem;
		color: var(--fg-2);
	}
	.nav-sizes {
		display: none;
		flex-wrap: wrap;
		gap: 0 0.5rem;
		margin-bottom: 0.75rem;
	}
	.nav-sizes .nav-hint {
		width: 100%;
	}
	button {
		min-height: 44px;
		padding: 0 1rem;
		border: 1px solid var(--border-strong);
		border-radius: 0.5rem;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	button[aria-pressed='true'] {
		border-color: var(--accent);
		box-shadow: inset 0 0 0 1px var(--accent);
		font-weight: 700;
	}
	.nav-screen {
		height: 26rem;
		border: 1px solid var(--border-strong);
		border-radius: 0.75rem;
		overflow: hidden;
	}
	iframe {
		width: 100%;
		height: 100%;
		border: 0;
		background: var(--bg);
	}
	/* Only wide screens have room to pretend to be a laptop or a phone. */
	@media (width >= 50em) {
		.nav-sizes {
			display: flex;
		}
		.phone {
			width: 20rem;
		}
		/* A whole laptop screen, made smaller so that it fits. */
		.laptop iframe {
			width: calc(100% / 0.7);
			height: calc(100% / 0.7);
			scale: 0.7;
			transform-origin: 0 0;
		}
	}
</style>
