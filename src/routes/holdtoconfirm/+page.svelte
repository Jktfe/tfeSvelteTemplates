<script lang="ts">
	import { flip } from 'svelte/animate';
	import { fade } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import HoldToConfirm from '$lib/components/HoldToConfirm.svelte';

	const shell = catalogShellPropsForSlug('/holdtoconfirm')!;

	const everything = [
		{ id: 1, name: 'Holiday photos', size: '214 pictures, 190 of the same sunset' },
		{ id: 2, name: 'novel-final-FINAL-2.doc', size: 'Chapter one' },
		{ id: 3, name: 'Things to do in 2019', size: '31 things, none done' }
	];
	let files = $state(everything);

	let duration = $state(1500);
	let color = $state('#6d28d9');
	let sent = $state(0);

	const motion = $derived(prefersReducedMotion.current ? 0 : 300);

	const codeExplanation =
		"The button is always in one of four steps: ready, holding, again or done. Pressing it starts a timer, and letting go stops it. CSS draws the hold by uncovering a second copy of the button from the left, but the timer decides when it's complete. A quick press can't be a hold, so it asks for a second press instead. That's also how screen readers and voice control can use it.";
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Accessible', 'Keyboard', 'Touch']} {codeExplanation}>
	{#snippet demo()}
		<div class="htc-demo">
			<section>
				<h3>Have a clear-out</h3>
				<p>Hold to delete, or press twice. Let go early if you change your mind.</p>
				<ul>
					{#each files as file (file.id)}
						<li animate:flip={{ duration: motion }} out:fade={{ duration: motion }}>
							<div>
								<strong>{file.name}</strong>
								<span>{file.size}</span>
							</div>
							<HoldToConfirm label="Hold to delete" onConfirm={() => (files = files.filter((f) => f.id !== file.id))} />
						</li>
					{:else}
						<li class="htc-empty">
							Doesn't that feel better?
							<button type="button" onclick={() => (files = everything)}>Bring them back</button>
						</li>
					{/each}
				</ul>
			</section>

			<section>
				<h3>Make it yours</h3>
				<div class="htc-controls">
					<label>Hold for {(duration / 1000).toFixed(1)}s <input type="range" min="500" max="4000" step="250" bind:value={duration} /></label>
					<label>Colour <input type="color" bind:value={color} /></label>
				</div>
				<div class="htc-stage">
					<HoldToConfirm label="Hold to send to everyone" doneLabel="Sent to everyone" {duration} {color} onConfirm={() => sent++} />
					<p>Sent {sent === 1 ? 'once' : `${sent} times`}.</p>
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
					<td><code>onConfirm</code></td>
					<td><code>() => void</code></td>
					<td><code>—</code></td>
					<td>Runs once the button has been held for long enough, or pressed twice.</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>'Hold to confirm'</code></td>
					<td>The words on the button.</td>
				</tr>
				<tr>
					<td><code>againLabel</code></td>
					<td><code>string</code></td>
					<td><code>'Press again to confirm'</code></td>
					<td>Shown after a quick press.</td>
				</tr>
				<tr>
					<td><code>doneLabel</code></td>
					<td><code>string</code></td>
					<td><code>'Done'</code></td>
					<td>Shown for two seconds afterwards.</td>
				</tr>
				<tr>
					<td><code>duration</code></td>
					<td><code>number</code></td>
					<td><code>1500</code></td>
					<td>How long to hold, in milliseconds.</td>
				</tr>
				<tr>
					<td><code>color</code></td>
					<td><code>string</code></td>
					<td><code>'#c81e1e'</code></td>
					<td>The colour that fills the button. Its text turns white, so pick a dark one.</td>
				</tr>
				<tr>
					<td><code>disabled</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Stops the button from being used. Cancels a hold that has started.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.htc-demo {
		display: grid;
		gap: 2.5rem;
	}

	section {
		display: grid;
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

	ul {
		display: grid;
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem 1rem;
		padding: 1rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
	}

	li div {
		display: grid;
		gap: 0.125rem;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	li span {
		color: var(--fg-2);
		font-size: 0.875rem;
	}

	li button {
		padding: 0.5rem 0.875rem;
		border: 1px solid var(--border);
		border-radius: var(--r-1);
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		cursor: pointer;
	}

	.htc-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 2rem;
	}

	label {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		color: var(--fg-2);
	}

	.htc-stage {
		display: grid;
		justify-items: center;
		gap: 1rem;
		padding: 2.5rem 1rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
	}
</style>
