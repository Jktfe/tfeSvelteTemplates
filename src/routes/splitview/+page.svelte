<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import SplitView from '$lib/components/SplitView.svelte';

	const shell = catalogShellPropsForSlug('/splitview')!;

	// Persistent: drive this from localStorage in a real app. We
	// keep it in $state so the demo's control surface (the size
	// slider below) updates the same primarySize the layout reads.
	let sidebarSize = $state(280);
	let verticalHeaderSize = $state(180);
	let editorSize = $state(420);
	let playgroundSize = $state(320);
	let playgroundMin = $state(120);
	let playgroundMax = $state(700);
	let collapsed = $state(false);
	let lastInteraction = $state('Drag the splitter or focus it and use the arrow keys.');

	function logInteraction(event: string) {
		lastInteraction = `${event} · size = ${sidebarSize}px`;
	}

	// A small fixture for the editor demo pane.
	const fixture = `// Resize me by dragging the gutter between the file tree
// and this editor. Try Tab → focus the splitter → arrow keys.
function greet(name) {
	return \`Hello, \${name}!\`;
}

console.log(greet('TFE'));
`;

	const codeExplanation =
		'SplitView renders two snippets around a focusable separator. The separator uses pointer-capture so a drag stays accurate even when the cursor leaves the window. Keyboard users Tab to the separator, arrow to nudge, Home/End to collapse or restore, and Enter or double-click to toggle — the same primarySize bindable backs both input paths so any consumer observing it sees a single source of truth.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'A11y', 'Layout', 'Pointer capture']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="sv-demo">
			<section class="sv-section">
				<h4>Sidebar + content (horizontal)</h4>
				<p>
					Drag the gutter or focus it (Tab) and use the arrow keys. The primary pane
					remembers its size through `bind:primarySize`.
				</p>
				<div class="sv-stage sv-stage--tall">
					<SplitView
						bind:primarySize={sidebarSize}
						minPrimary={180}
						maxPrimary={520}
						bind:collapsed
						ariaLabel="Resize sidebar"
					>
						{#snippet primary()}
							<div class="sv-pane sv-pane--primary">
								<strong>Files</strong>
								<ul>
									<li>📄 index.svelte</li>
									<li>📄 +layout.svelte</li>
									<li>📁 components</li>
									<li>📁 routes</li>
									<li>📄 README.md</li>
								</ul>
							</div>
						{/snippet}
						{#snippet secondary()}
							<div class="sv-pane sv-pane--secondary">
								<strong>Editor preview</strong>
								<pre>{fixture}</pre>
							</div>
						{/snippet}
					</SplitView>
				</div>
				<div class="sv-strip">
					<span>Active: <code>{sidebarSize}px</code></span>
					<span>Collapsed: <code>{collapsed}</code></span>
					<button type="button" class="sv-btn" onclick={() => (collapsed = !collapsed)}>
						Toggle collapse
					</button>
				</div>
			</section>

			<section class="sv-section">
				<h4>Vertical — header + scrolling body</h4>
				<p>
					Stacked orientation. Same drag and keyboard mechanics, just rotated. Useful for
					docked toolbars above scrolling content.
				</p>
				<div class="sv-stage sv-stage--medium">
					<SplitView
						orientation="vertical"
						bind:primarySize={verticalHeaderSize}
						minPrimary={80}
						maxPrimary={260}
						ariaLabel="Resize header"
					>
						{#snippet primary()}
							<div class="sv-pane sv-pane--primary">
								<strong>Header</strong>
								<p>Toolbar, breadcrumb, anything you want pinned to the top.</p>
							</div>
						{/snippet}
						{#snippet secondary()}
							<div class="sv-pane sv-pane--secondary">
								<strong>Scrolling body</strong>
								<p>
									This region grows to fill the remaining space. Add as much content as
									you like — the SplitView won't reflow because the gutter held a fixed
									pixel size.
								</p>
								<p>
									Try dragging the horizontal splitter above: the header is the primary
									pane, this is the secondary pane, and the layout stays stable.
								</p>
							</div>
						{/snippet}
					</SplitView>
				</div>
				<div class="sv-strip">
					<span>Header height: <code>{verticalHeaderSize}px</code></span>
				</div>
			</section>

			<section class="sv-section">
				<h4>Interactive playground</h4>
				<p>Drive the same SplitView from sliders to see how min/max bounds feel.</p>
				<div class="sv-controls">
					<label class="sv-control">
						<span>primarySize: <code>{playgroundSize}px</code></span>
						<input type="range" min="80" max="900" step="8" bind:value={playgroundSize} />
					</label>
					<label class="sv-control">
						<span>minPrimary: <code>{playgroundMin}px</code></span>
						<input type="range" min="40" max="400" step="8" bind:value={playgroundMin} />
					</label>
					<label class="sv-control">
						<span>maxPrimary: <code>{playgroundMax}px</code></span>
						<input type="range" min="200" max="1200" step="8" bind:value={playgroundMax} />
					</label>
				</div>
				<div class="sv-stage sv-stage--medium">
					<SplitView
						bind:primarySize={playgroundSize}
						minPrimary={playgroundMin}
						maxPrimary={playgroundMax}
						ariaLabel="Resize playground"
					>
						{#snippet primary()}
							<div class="sv-pane sv-pane--primary">
								<strong>Primary</strong>
								<p>Resize with the sliders above or grab the gutter.</p>
							</div>
						{/snippet}
						{#snippet secondary()}
							<div class="sv-pane sv-pane--secondary">
								<strong>Secondary</strong>
								<p>Fills the rest of the stage.</p>
							</div>
						{/snippet}
					</SplitView>
				</div>
			</section>

			<section class="sv-section">
				<h4>Editor + preview (horizontal, equal halves)</h4>
				<p>
					The classic two-pane editor / preview layout. Primary starts at 420px, secondary
					takes the rest.
				</p>
				<div class="sv-stage sv-stage--medium">
					<SplitView
						bind:primarySize={editorSize}
						minPrimary={240}
						maxPrimary={760}
						ariaLabel="Resize editor"
					>
						{#snippet primary()}
							<div class="sv-pane sv-pane--primary">
								<strong>Editor</strong>
								<textarea class="sv-textarea" readonly value={fixture}></textarea>
							</div>
						{/snippet}
						{#snippet secondary()}
							<div class="sv-pane sv-pane--secondary">
								<strong>Preview</strong>
								<p>Render of the editor contents.</p>
								<pre>{fixture}</pre>
							</div>
						{/snippet}
					</SplitView>
				</div>
				<div class="sv-strip">
					<span>Editor: <code>{editorSize}px</code></span>
					<button
						type="button"
						class="sv-btn"
						onclick={() => logInteraction('Reset')}
						onmouseup={() => logInteraction('Reset')}
					>
						Log interaction
					</button>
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
					<td><code>orientation</code></td>
					<td><code>'horizontal' | 'vertical'</code></td>
					<td><code>'horizontal'</code></td>
					<td>Side-by-side or stacked panes.</td>
				</tr>
				<tr>
					<td><code>primarySize</code></td>
					<td><code>number</code></td>
					<td><code>280</code></td>
					<td>Bindable pixel size of the primary pane along its layout axis.</td>
				</tr>
				<tr>
					<td><code>minPrimary</code></td>
					<td><code>number</code></td>
					<td><code>80</code></td>
					<td>Hard lower bound applied after every change (drag, keyboard, prop).</td>
				</tr>
				<tr>
					<td><code>maxPrimary</code></td>
					<td><code>number</code></td>
					<td><code>Infinity</code></td>
					<td>Hard upper bound. Use a finite value to leave room for the secondary pane.</td>
				</tr>
				<tr>
					<td><code>collapsed</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Bindable. When true, primary collapses to its minimum.</td>
				</tr>
				<tr>
					<td><code>ariaLabel</code></td>
					<td><code>string</code></td>
					<td><code>'Resize splitter'</code></td>
					<td>Accessible name for the separator.</td>
				</tr>
				<tr>
					<td><code>primary</code></td>
					<td><code>Snippet</code></td>
					<td>required</td>
					<td>Primary pane content.</td>
				</tr>
				<tr>
					<td><code>secondary</code></td>
					<td><code>Snippet</code></td>
					<td>required</td>
					<td>Secondary pane content.</td>
				</tr>
				<tr>
					<td><code>class</code></td>
					<td><code>string</code></td>
					<td><code>''</code></td>
					<td>Extra CSS class on the root.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.sv-demo {
		display: grid;
		gap: 26px;
	}
	.sv-section h4 {
		margin: 0 0 6px;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
		color: var(--fg-1);
	}
	.sv-section p {
		margin: 0 0 10px;
		font-size: 13px;
		line-height: 1.5;
		color: var(--fg-2);
	}
	.sv-stage {
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		overflow: hidden;
		background: var(--surface);
	}
	.sv-stage--tall {
		height: 320px;
	}
	.sv-stage--medium {
		height: 240px;
	}
	.sv-pane {
		height: 100%;
		padding: 14px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.sv-pane--primary {
		background: var(--surface-2);
		color: var(--fg-1);
	}
	.sv-pane--secondary {
		background: var(--surface);
		color: var(--fg-1);
	}
	.sv-pane strong {
		font-family: var(--font-display);
		font-size: 14px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--fg-1);
	}
	.sv-pane ul {
		margin: 4px 0 0;
		padding-left: 1.1rem;
		font-family: var(--font-mono);
		font-size: 13px;
		color: var(--fg-2);
		line-height: 1.7;
	}
	.sv-pane pre {
		margin: 0;
		padding: 10px 12px;
		background: var(--code-bg, rgba(0, 0, 0, 0.04));
		border-radius: var(--r-1);
		font-family: var(--font-mono);
		font-size: 12px;
		color: var(--fg-1);
		white-space: pre-wrap;
		overflow: auto;
		flex: 1;
		min-height: 0;
	}
	.sv-strip {
		display: flex;
		flex-wrap: wrap;
		gap: 14px;
		align-items: center;
		font-size: 13px;
		color: var(--fg-2);
	}
	.sv-strip code {
		font-family: var(--font-mono);
		color: var(--fg-1);
	}
	.sv-btn {
		padding: 0.4rem 0.85rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-1);
		font-size: 13px;
		color: var(--fg-1);
		cursor: pointer;
	}
	.sv-btn:hover {
		background: var(--surface-2);
	}
	.sv-controls {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 12px;
		margin: 0 0 12px;
	}
	.sv-control {
		display: flex;
		flex-direction: column;
		gap: 4px;
		font-size: 12px;
		color: var(--fg-2);
	}
	.sv-control code {
		font-family: var(--font-mono);
		color: var(--fg-1);
	}
	.sv-control input[type='range'] {
		width: 100%;
	}
	.sv-textarea {
		flex: 1;
		min-height: 0;
		padding: 10px 12px;
		border: 1px solid var(--border);
		border-radius: var(--r-1);
		background: var(--surface-2);
		color: var(--fg-1);
		font-family: var(--font-mono);
		font-size: 12px;
		resize: none;
	}
</style>
