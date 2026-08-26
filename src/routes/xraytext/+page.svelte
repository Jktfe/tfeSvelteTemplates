<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import XrayText from '$lib/components/XrayText.svelte';

	const shell = catalogShellPropsForSlug('/xraytext')!;

	let pattern = $state<'dots' | 'lines' | 'cross' | 'diagonal'>('dots');
	let density = $state<'sparse' | 'normal' | 'dense'>('normal');
	let revealOn = $state<'hover' | 'click' | 'always' | 'manual'>('hover');
	let manualOpen = $state(false);

	const codeExplanation =
		'XrayText renders a masked text layer (background-clip: text + -webkit-mask-image from an inline SVG data URI) and an optional reveal layer that becomes visible on hover, focus, click, or always. The visible text is aria-hidden with a sibling visually-hidden SR text span carrying the accessible label — keyboard users get the same triggers as pointer users, and click mode is a real <button> with Enter/Space toggling.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'A11y', 'Typography', 'Mask']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="xt-demo">
			<section class="xt-section">
				<h4>Hover reveal — dots pattern</h4>
				<p>
					Hover or focus the text. The mask punches through to reveal "HELLO" beneath the
					"CLASSIFIED" surface.
				</p>
				<div class="xt-stage">
					<XrayText
						text="CLASSIFIED"
						revealText="HELLO"
						pattern="dots"
						density="normal"
						revealOn="hover"
					/>
				</div>
				<div class="xt-strip">
					<span>Hover or focus to reveal. The SR text reads: "CLASSIFIED hidden, hover or focus to reveal".</span>
				</div>
			</section>

			<section class="xt-section">
				<h4>Click reveal — lines pattern</h4>
				<p>
					Click the text (or press Enter / Space when focused) to toggle the reveal. Useful
					for interactive labels.
				</p>
				<div class="xt-stage">
					<XrayText
						text="BEFORE"
						revealText="AFTER"
						pattern="lines"
						density="normal"
						revealOn="click"
					/>
				</div>
				<div class="xt-strip">
					<span>Click to toggle. Real &lt;button&gt; with Enter / Space support.</span>
				</div>
			</section>

			<section class="xt-section">
				<h4>Always-open decorative — cross pattern, dense</h4>
				<p>
					Static decorative use. No trigger needed; the pattern is always visible. Useful for
					masthead-style typographic effects.
				</p>
				<div class="xt-stage">
					<XrayText
						text="TFE / SVELTE"
						pattern="cross"
						density="dense"
						revealOn="always"
					/>
				</div>
			</section>

			<section class="xt-section">
				<h4>Interactive playground</h4>
				<p>Drive the same XrayText from controls to see how pattern, density, and reveal mode feel.</p>
				<div class="xt-controls">
					<label class="xt-control">
						<span>pattern</span>
						<select bind:value={pattern}>
							<option value="dots">dots</option>
							<option value="lines">lines</option>
							<option value="cross">cross</option>
							<option value="diagonal">diagonal</option>
						</select>
					</label>
					<label class="xt-control">
						<span>density</span>
						<select bind:value={density}>
							<option value="sparse">sparse</option>
							<option value="normal">normal</option>
							<option value="dense">dense</option>
						</select>
					</label>
					<label class="xt-control">
						<span>revealOn</span>
						<select bind:value={revealOn}>
							<option value="hover">hover</option>
							<option value="click">click</option>
							<option value="always">always</option>
							<option value="manual">manual</option>
						</select>
					</label>
					{#if revealOn === 'manual'}
						<label class="xt-control xt-control--inline">
							<input type="checkbox" bind:checked={manualOpen} />
							<span>manualOpen</span>
						</label>
					{/if}
				</div>
				<div class="xt-stage">
					<XrayText
						text="PLAYGROUND"
						revealText="WELCOME"
						{pattern}
						{density}
						{revealOn}
						bind:manualOpen
					/>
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
					<td><code>text</code></td>
					<td><code>string</code></td>
					<td>required</td>
					<td>The visible (masked) text.</td>
				</tr>
				<tr>
					<td><code>revealText</code></td>
					<td><code>string</code></td>
					<td><code>undefined</code></td>
					<td>Optional second text layer revealed on trigger.</td>
				</tr>
				<tr>
					<td><code>pattern</code></td>
					<td><code>'dots' | 'lines' | 'cross' | 'diagonal'</code></td>
					<td><code>'dots'</code></td>
					<td>Mask pattern shape.</td>
				</tr>
				<tr>
					<td><code>density</code></td>
					<td><code>'sparse' | 'normal' | 'dense'</code></td>
					<td><code>'normal'</code></td>
					<td>Mask density (smaller tile = denser).</td>
				</tr>
				<tr>
					<td><code>revealOn</code></td>
					<td><code>'hover' | 'click' | 'always' | 'manual'</code></td>
					<td><code>'hover'</code></td>
					<td>Trigger mode.</td>
				</tr>
				<tr>
					<td><code>manualOpen</code></td>
					<td><code>boolean</code> (bindable)</td>
					<td><code>false</code></td>
					<td>When <code>revealOn='manual'</code>, externally controls open state.</td>
				</tr>
				<tr>
					<td><code>revealColor</code></td>
					<td><code>string</code></td>
					<td><code>'rgba(15, 23, 42, 0.92)'</code></td>
					<td>Reveal layer colour.</td>
				</tr>
				<tr>
					<td><code>ariaLabel</code></td>
					<td><code>string</code></td>
					<td><code>undefined</code></td>
					<td>Accessible name override. Default composes from <code>text</code> + <code>revealText</code>.</td>
				</tr>
				<tr>
					<td><code>class</code></td>
					<td><code>string</code></td>
					<td><code>''</code></td>
					<td>Extra CSS class on the host element.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.xt-demo {
		display: grid;
		gap: 26px;
	}
	.xt-section h4 {
		margin: 0 0 6px;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
		color: var(--fg-1);
	}
	.xt-section p {
		margin: 0 0 10px;
		font-size: 13px;
		line-height: 1.5;
		color: var(--fg-2);
	}
	.xt-stage {
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		padding: 32px 24px;
		background: var(--surface);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 36px;
		min-height: 120px;
	}
	.xt-stage :global(.xray) {
		font-size: 36px;
		font-family: var(--font-display);
	}
	.xt-strip {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		align-items: center;
		font-size: 13px;
		color: var(--fg-2);
	}
	.xt-controls {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
		gap: 12px;
		margin: 0 0 12px;
	}
	.xt-control {
		display: flex;
		flex-direction: column;
		gap: 4px;
		font-size: 12px;
		color: var(--fg-2);
	}
	.xt-control--inline {
		flex-direction: row;
		align-items: center;
		gap: 8px;
	}
	.xt-control select {
		width: 100%;
	}
</style>
