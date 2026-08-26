<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import SpecularSurface from '$lib/components/SpecularSurface.svelte';

	const shell = catalogShellPropsForSlug('/specularsurface')!;

	let intensity = $state<'subtle' | 'normal' | 'strong'>('normal');
	let size = $state(400);
	let angle = $state(135);
	let mode = $state<'auto' | 'always' | 'hover' | 'never'>('auto');
	let disabled = $state(false);
	let lastInteraction = $state('Move your pointer across the cards below.');

	function logMove(label: string) {
		lastInteraction = `${label} · intensity=${intensity} · size=${size}px`;
	}

	const codeExplanation =
		'SpecularSurface renders an aria-hidden radial-gradient overlay that follows the pointer via reactive CSS custom properties. The overlay is pointer-events: none, so every click and selection falls through to the children — the wrapper is purely a visual effect, never an interaction barrier. prefers-reduced-transparency hides the overlay entirely; the wrapper stays accessible for users who prefer opaque surfaces.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'A11y', 'Ambient', 'Pointer']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="ss-demo">
			<section class="ss-section">
				<h4>Card with default highlight</h4>
				<p>
					Move your pointer across the card. The highlight tracks the cursor. Click any button
					inside — clicks fall through the overlay to the children.
				</p>
				<div class="ss-stage">
					<SpecularSurface>
						<div class="ss-card">
							<strong>Interactive card</strong>
							<p>This card has a SpecularSurface wrapper. Buttons stay clickable.</p>
							<button type="button" class="ss-btn" onclick={() => logMove('Default card clicked')}>
								Click me
							</button>
						</div>
					</SpecularSurface>
				</div>
				<div class="ss-strip">
					<span>Last interaction: <code>{lastInteraction}</code></span>
				</div>
			</section>

			<section class="ss-section">
				<h4>Hero image — strong intensity</h4>
				<p>
					Larger size and strong intensity give a dramatic, almost cinematic feel. Useful for
					landing-page heroes where the surface should feel 'lit'.
				</p>
				<div class="ss-stage ss-stage--tall">
					<SpecularSurface intensity="strong" size={600}>
						<div class="ss-hero">
							<strong>Hero surface</strong>
							<p>Strong intensity, larger size. Try the entire stage.</p>
						</div>
					</SpecularSurface>
				</div>
			</section>

			<section class="ss-section">
				<h4>Interactive playground</h4>
				<p>Drive the same SpecularSurface from sliders to see how intensity, size, and mode feel.</p>
				<div class="ss-controls">
					<label class="ss-control">
						<span>intensity</span>
						<select bind:value={intensity}>
							<option value="subtle">subtle</option>
							<option value="normal">normal</option>
							<option value="strong">strong</option>
						</select>
					</label>
					<label class="ss-control">
						<span>size: <code>{size}px</code></span>
						<input type="range" min="100" max="900" step="20" bind:value={size} />
					</label>
					<label class="ss-control">
						<span>angle: <code>{angle}°</code></span>
						<input type="range" min="0" max="359" step="5" bind:value={angle} />
					</label>
					<label class="ss-control">
						<span>mode</span>
						<select bind:value={mode}>
							<option value="auto">auto</option>
							<option value="always">always</option>
							<option value="hover">hover</option>
							<option value="never">never</option>
						</select>
					</label>
					<label class="ss-control ss-control--inline">
						<input type="checkbox" bind:checked={disabled} />
						<span>disabled</span>
					</label>
				</div>
				<div class="ss-stage">
					<SpecularSurface {intensity} {size} {angle} {mode} {disabled}>
						<div class="ss-card">
							<strong>Playground card</strong>
							<p>Move the pointer, change controls, watch the highlight respond.</p>
						</div>
					</SpecularSurface>
				</div>
			</section>

			<section class="ss-section">
				<h4>Disabled — no overlay</h4>
				<p>
					When disabled is true, the wrapper stays in the DOM but renders no overlay. Useful
					for conditionally turning the effect off without unmounting the surface.
				</p>
				<div class="ss-stage">
					<SpecularSurface mode="always" disabled>
						<div class="ss-card">
							<strong>Plain card</strong>
							<p>No highlight overlay. Static.</p>
						</div>
					</SpecularSurface>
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
					<td><code>intensity</code></td>
					<td><code>'subtle' | 'normal' | 'strong'</code></td>
					<td><code>'normal'</code></td>
					<td>Strength of the highlight gradient.</td>
				</tr>
				<tr>
					<td><code>angle</code></td>
					<td><code>number</code> (deg)</td>
					<td><code>135</code></td>
					<td>Hint angle for the highlight; 0 = top→bottom, 90 = left→right.</td>
				</tr>
				<tr>
					<td><code>size</code></td>
					<td><code>number</code> (px)</td>
					<td><code>400</code></td>
					<td>Diameter of the radial gradient in pixels.</td>
				</tr>
				<tr>
					<td><code>tint</code></td>
					<td><code>string</code></td>
					<td><code>'rgba(255, 255, 255, 0.18)'</code></td>
					<td>Highlight tint colour.</td>
				</tr>
				<tr>
					<td><code>mode</code></td>
					<td><code>'auto' | 'always' | 'hover' | 'never'</code></td>
					<td><code>'auto'</code></td>
					<td>When the highlight shows. Auto resolves per device.</td>
				</tr>
				<tr>
					<td><code>disabled</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Disable the overlay without unmounting.</td>
				</tr>
				<tr>
					<td><code>children</code></td>
					<td><code>Snippet</code></td>
					<td>required</td>
					<td>Content to wrap.</td>
				</tr>
				<tr>
					<td><code>class</code></td>
					<td><code>string</code></td>
					<td><code>''</code></td>
					<td>Extra CSS class on the wrapper.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.ss-demo {
		display: grid;
		gap: 26px;
	}
	.ss-section h4 {
		margin: 0 0 6px;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
		color: var(--fg-1);
	}
	.ss-section p {
		margin: 0 0 10px;
		font-size: 13px;
		line-height: 1.5;
		color: var(--fg-2);
	}
	.ss-stage {
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		overflow: hidden;
		background: var(--surface);
	}
	.ss-stage--tall {
		height: 240px;
	}
	.ss-card {
		padding: 24px;
		min-height: 140px;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.ss-hero {
		padding: 32px;
		min-height: 220px;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.ss-card strong,
	.ss-hero strong {
		font-family: var(--font-display);
		font-size: 16px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--fg-1);
	}
	.ss-card p,
	.ss-hero p {
		margin: 0;
		color: var(--fg-2);
		font-size: 14px;
		line-height: 1.5;
	}
	.ss-btn {
		align-self: flex-start;
		padding: 0.5rem 1rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-1);
		font-size: 13px;
		color: var(--fg-1);
		cursor: pointer;
		transition: background var(--dur-fast);
	}
	.ss-btn:hover {
		background: var(--surface-2);
	}
	.ss-strip {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		align-items: center;
		font-size: 13px;
		color: var(--fg-2);
	}
	.ss-strip code {
		font-family: var(--font-mono);
		color: var(--fg-1);
	}
	.ss-controls {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 12px;
		margin: 0 0 12px;
	}
	.ss-control {
		display: flex;
		flex-direction: column;
		gap: 4px;
		font-size: 12px;
		color: var(--fg-2);
	}
	.ss-control code {
		font-family: var(--font-mono);
		color: var(--fg-1);
	}
	.ss-control--inline {
		flex-direction: row;
		align-items: center;
		gap: 8px;
	}
	.ss-control select,
	.ss-control input[type='range'] {
		width: 100%;
	}
</style>
