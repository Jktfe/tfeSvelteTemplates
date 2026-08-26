<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import CommandK from '$lib/components/CommandK.svelte';

	const shell = catalogShellPropsForSlug('/commandk')!;

	// Demo sections that include both navigation targets and
	// action-style items so callers can see the breadth of the
	// launcher. In a real app these would come from the route
	// manifest + a caller-supplied actions array.
	type DemoItem = {
		id: string;
		label: string;
		href?: string;
		action?: () => void;
		keywords?: string;
	};

	type DemoSection = {
		id: string;
		label: string;
		icon?: string;
		items: DemoItem[];
	};

	const demoSections: DemoSection[] = [
		{
			id: 'navigation',
			label: 'Navigation',
			icon: '🧭',
			items: [
				{ id: 'home', label: 'Home', href: '/', keywords: 'index landing root' },
				{ id: 'components', label: 'Components directory', href: '/components', keywords: 'catalog browse' },
				{ id: 'drawer', label: 'Drawer demo', href: '/drawer', keywords: 'modal slide' },
				{ id: 'splitview', label: 'SplitView demo', href: '/splitview', keywords: 'resizable pane' },
				{ id: 'navbar', label: 'Navbar demo', href: '/navbar', keywords: 'top menu header' }
			]
		},
		{
			id: 'actions',
			label: 'Actions',
			icon: '⚡',
			items: [
				{
					id: 'console-log',
					label: 'Console.log from launcher',
					keywords: 'demo debug',
					action: () => {
						console.log('Launcher action fired at', new Date().toISOString());
					}
				},
				{
					id: 'alert',
					label: 'Show alert',
					keywords: 'notification popup',
					action: () => {
						alert('Hello from CommandK');
					}
				}
			]
		}
	];

	let lastActivated = $state('Press ⌘K (Mac) or Ctrl+K to open the launcher.');

	function onNavigate(href: string) {
		lastActivated = `navigate → ${href}`;
	}

	const codeExplanation =
		'CommandK mounts a global ⌘K/Ctrl+K hotkey listener via svelte:window. When triggered it shows a modal with role=dialog and aria-modal=true. Sections come from the caller (or a default fallback). Items with href navigate via SvelteKit goto() (dynamically imported so unit tests run without the SvelteKit runtime); items with action() invoke the function. Keyboard nav: ↑↓ to move, Enter to activate, Esc to close. Tab cycles inside the focus trap; body scroll is locked while open.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'A11y', 'SvelteKit', 'Navigation']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="ck-demo">
			<section class="ck-section">
				<h4>Press ⌘K (or Ctrl+K) anywhere</h4>
				<p>
					The launcher listens on <code>svelte:window</code>. Try it now — focus the
					input, type to filter, ↑↓ to navigate, Enter to activate, Esc to close.
				</p>
				<div class="ck-stage">
					<div class="ck-placeholder">
						<strong>Try the launcher</strong>
						<p>⌘K / Ctrl+K opens it. Last activation: <code>{lastActivated}</code></p>
					</div>
				</div>
			</section>

			<section class="ck-section">
				<h4>Built-in sections</h4>
				<p>
					The demo sections include both navigation targets (with href) and action items
					(with action callbacks). Real apps would source sections from the route manifest +
					a caller-supplied actions array.
				</p>
				<ul class="ck-list">
					{#each demoSections as section (section.id)}
						<li>
							<strong>{section.icon} {section.label}</strong>
							<ul>
								{#each section.items as item (item.id)}
									<li>
										<code>{item.label}</code>
										{#if item.href}
											<span class="ck-meta">→ {item.href}</span>
										{:else}
											<span class="ck-meta">→ action()</span>
										{/if}
									</li>
								{/each}
							</ul>
						</li>
					{/each}
				</ul>
			</section>

			<section class="ck-section">
				<h4>How consumers mount it</h4>
				<p>
					Mount once near the app root (e.g. in <code>+layout.svelte</code>) so the hotkey
					listener is global. The component is otherwise inert.
				</p>
				<pre class="ck-code">{`<script lang="ts">
  import CommandK from '$lib/components/CommandK.svelte';
</` + `script>

<CommandK
  sections={[
    { id: 'nav', label: 'Navigation', items: [...] },
    { id: 'actions', label: 'Actions', items: [...] }
  ]}
/>
<slot />`}</pre>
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
					<td><code>hotkey</code></td>
					<td><code>string</code></td>
					<td><code>'mod+k'</code></td>
					<td>Hotkey to open. <code>mod</code> = Cmd on Mac, Ctrl elsewhere.</td>
				</tr>
				<tr>
					<td><code>placeholder</code></td>
					<td><code>string</code></td>
					<td><code>'Type to navigate…'</code></td>
					<td>Input placeholder text.</td>
				</tr>
				<tr>
					<td><code>emptyMessage</code></td>
					<td><code>string</code></td>
					<td><code>'No matches'</code></td>
					<td>Shown when the filter yields no results.</td>
				</tr>
				<tr>
					<td><code>sections</code></td>
					<td><code>CommandSection[]</code></td>
					<td>built-in fallback</td>
					<td>Sections to render. Each has <code>{`{id, label, icon?, items}`}</code> where <code>items</code> are <code>{`{id, label, href?, action?, keywords?}`}</code>.</td>
				</tr>
				<tr>
					<td><code>ariaLabel</code></td>
					<td><code>string</code></td>
					<td><code>'Command launcher'</code></td>
					<td>Accessible name for the dialog.</td>
				</tr>
				<tr>
					<td><code>onNavigate</code></td>
					<td><code>(href: string) =&gt; void</code></td>
					<td>uses SvelteKit <code>goto()</code></td>
					<td>Override the default navigation handler.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<!-- Mount a live CommandK so the demo actually responds to the
     ⌘K hotkey. Without this mount the dialog is only documented,
     never reachable in the running app. -->
<CommandK sections={demoSections} onNavigate={onNavigate} />

<style>
	.ck-demo {
		display: grid;
		gap: 26px;
	}
	.ck-section h4 {
		margin: 0 0 6px;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
		color: var(--fg-1);
	}
	.ck-section p {
		margin: 0 0 10px;
		font-size: 13px;
		line-height: 1.5;
		color: var(--fg-2);
	}
	.ck-section code {
		font-family: var(--font-mono);
		font-size: 0.92em;
		background: var(--surface-2);
		padding: 0.05em 0.35em;
		border-radius: var(--r-1);
		color: var(--fg-1);
	}
	.ck-stage {
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
		padding: 32px 24px;
	}
	.ck-placeholder {
		text-align: center;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.ck-placeholder strong {
		font-family: var(--font-display);
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--fg-1);
	}
	.ck-placeholder p {
		margin: 0;
		color: var(--fg-2);
		font-size: 14px;
	}
	.ck-list {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 14px;
	}
	.ck-list strong {
		font-family: var(--font-display);
		font-size: 14px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--fg-1);
	}
	.ck-list ul {
		list-style: none;
		padding: 0;
		margin: 6px 0 0;
		display: grid;
		gap: 4px;
	}
	.ck-list li {
		font-size: 13px;
		color: var(--fg-2);
		display: flex;
		gap: 12px;
		align-items: baseline;
	}
	.ck-meta {
		font-family: var(--font-mono);
		font-size: 11px;
		color: var(--fg-2);
		opacity: 0.7;
	}
	.ck-code {
		font-family: var(--font-mono);
		font-size: 12px;
		background: var(--surface-2);
		padding: 14px;
		border-radius: var(--r-2);
		overflow: auto;
		color: var(--fg-1);
	}
</style>
