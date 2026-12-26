<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import Pendulum from '$lib/components/Pendulum.svelte';

	const shell = catalogShellPropsForSlug('/pendulum')!;

	let angle = $state(12);
	let rope = $state(48);
	let rings = $state(0);
	let bell: Pendulum;

	const lanterns = [
		{ rope: 24, color: '#f97316' },
		{ rope: 88, color: '#facc15' },
		{ rope: 48, color: '#f472b6' },
		{ rope: 120, color: '#34d399' },
		{ rope: 64, color: '#60a5fa' }
	];

	const codeExplanation =
		"Each push is one animation: a wave that starts at rest, swings out, and fades to nothing. The browser adds a new push to any swing that's already going, just as a real pendulum does, so it never jumps. The script works out how many swings to fit in from the length of the rope, because longer pendulums swing more slowly. The rope is part of what turns, so nothing ever comes loose.";
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Animation', 'Physics']} {codeExplanation}>
	{#snippet demo()}
		<div class="pd-demo">
			<section>
				<h3>The tea room</h3>
				<div class="pd-wall">
					<div class="pd-bracket"></div>
					<Pendulum {angle} {rope}>
						<div class="pd-sign"><strong>The Dunked Biscuit</strong> <span>Tea room · Open late</span></div>
					</Pendulum>
				</div>
				<div class="pd-controls">
					<label>How far it swings: {angle}° <input type="range" min="2" max="40" bind:value={angle} /></label>
					<label>Length of the rope: {rope}px <input type="range" min="0" max="120" step="4" bind:value={rope} /></label>
				</div>
			</section>

			<section>
				<h3>Run your pointer along the lanterns</h3>
				<div class="pd-night">
					{#each lanterns as lantern (lantern.color)}
						<Pendulum angle={16} rope={lantern.rope}>
							<svg viewBox="0 0 48 64" width="48" height="64" aria-hidden="true">
								<path d="M17 5h14v6H17zM17 47h14v6H17zM24 53v9" fill="#78350f" stroke="#78350f" stroke-width="2" />
								<ellipse cx="24" cy="29" rx="22" ry="20" fill={lantern.color} />
								<path d="M24 9v40M15 11q-9 18 0 36M33 11q9 18 0 36" fill="none" stroke="#000000" stroke-opacity="0.2" stroke-width="2" />
							</svg>
						</Pendulum>
					{/each}
				</div>
			</section>

			<section>
				<h3>Ring for tea</h3>
				<div class="pd-bell">
					<Pendulum bind:this={bell} angle={24} rope={20}>
						<svg viewBox="0 0 80 84" width="80" height="84" aria-hidden="true">
							<circle cx="40" cy="73" r="9" fill="#92400e" />
							<path d="M40 2c18 0 24 14 25 32 1 17 4 24 11 31 2 3 1 6-3 6H7c-4 0-5-3-3-6 7-7 10-14 11-31C16 16 22 2 40 2z" fill="#f59e0b" />
							<path d="M27 18q-4 9-4 24" fill="none" stroke="#fef3c7" stroke-width="5" stroke-linecap="round" />
						</svg>
					</Pendulum>
				</div>
				<button
					type="button"
					onclick={() => {
						rings++;
						bell.swing(rings % 2 ? 1 : -1);
					}}>Ring the bell</button
				>
				<p role="status">{rings ? `Rung ${rings} ${rings === 1 ? 'time' : 'times'}. ${rings < 5 ? 'The kettle is on.' : 'They heard you.'}` : ''}</p>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>children</code></td>
					<td><code>Snippet</code></td>
					<td><code>—</code></td>
					<td>What hangs from the rope.</td>
				</tr>
				<tr>
					<td><code>angle</code></td>
					<td><code>number</code></td>
					<td><code>12</code></td>
					<td>How far one push swings it, in degrees.</td>
				</tr>
				<tr>
					<td><code>rope</code></td>
					<td><code>number</code></td>
					<td><code>40</code></td>
					<td>How long the rope is, in pixels. Longer ropes swing more slowly.</td>
				</tr>
			</tbody>
		</table>
		<p>To push it yourself, use <code>bind:this</code> and call <code>swing()</code>, or <code>swing(-1)</code> to push it the other way.</p>
	{/snippet}
</ComponentPageShell>

<style>
	.pd-demo {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
	}

	section {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.75rem;
	}

	h3 {
		margin: 0;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
	}

	p {
		margin: 0;
		color: var(--fg-2);
	}

	/* A brick wall and a night sky look the same in both themes. */
	.pd-wall,
	.pd-night {
		overflow: clip;
		border-radius: var(--r-2);
		text-align: center;
	}

	.pd-wall {
		min-height: 20rem;
		padding-top: 2rem;
		background:
			linear-gradient(#0000 calc(100% - 3px), #cbb8a4 0) 0 0 / 100% 24px,
			linear-gradient(90deg, #0000 calc(100% - 3px), #cbb8a4 0) 0 0 / 64px 48px,
			linear-gradient(90deg, #0000 calc(100% - 3px), #cbb8a4 0) 32px 24px / 64px 48px,
			#b4694a;
		color: #292524;
	}

	.pd-bracket {
		width: min(14rem, 70%);
		height: 8px;
		margin-inline: auto;
		border-radius: 4px;
		background: #292524;
	}

	.pd-sign {
		display: grid;
		gap: 0.25rem;
		padding: 1rem 1.25rem;
		border: 3px solid #fcd34d;
		border-radius: 0.5rem;
		background: #14532d;
		color: #fef3c7;
		box-shadow: 0 0.5rem 1rem rgb(0 0 0 / 0.3);
	}

	.pd-sign strong {
		font-family: Georgia, serif;
		font-size: 1.375rem;
	}

	.pd-sign span {
		font-size: 0.875rem;
	}

	.pd-night {
		display: flex;
		justify-content: space-evenly;
		min-height: 15rem;
		border-top: 6px solid #78350f;
		background: linear-gradient(#0f172a, #312e81);
		color: #cbd5e1;
	}

	.pd-bell {
		min-height: 8rem;
		text-align: center;
		color: var(--fg-2);
	}

	button {
		justify-self: center;
		padding: 0.625rem 1rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		cursor: pointer;
	}

	[role='status'] {
		min-height: 1.5em;
		text-align: center;
	}

	.pd-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 2rem;
		color: var(--fg-1);
	}

	label {
		display: grid;
		gap: 0.375rem;
	}
</style>
