<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import NeonSign from '$lib/components/NeonSign.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/neonsign')!;

	let mended = $state(false);
	let open = $state(true);

	const codeExplanation =
		'The words are ordinary text, and the glow is four text shadows in one colour. A letter in brackets gets a span of its own with no shadow. The stutter is a CSS animation that plays once as the sign comes on, so there is nothing to pause.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS only', 'Text']} {codeExplanation}>
	{#snippet demo()}
		<h3>The high street, after closing time</h3>
		<ul class="street" role="list">
			<li class="plants">
				<NeonSign text={mended ? 'Fresh plants' : 'Fresh p[l]ants'} />
				<p>{mended ? 'Much quieter now.' : 'Three people have asked to try some on.'}</p>
				<button type="button" onclick={() => (mended = !mended)}>{mended ? 'Break the L' : 'Mend the L'}</button>
			</li>
			<li class="chairs">
				<NeonSign text="[C]hair repairs" />
				<p>Sorry, we can’t do your fringe.</p>
			</li>
			<li class="cafe">
				<NeonSign text="Open" on={open} />
				<p>{open ? 'The kettle is on too.' : 'Somebody still wants a scone.'}</p>
				<label><input type="checkbox" role="switch" bind:checked={open} /> Café sign</label>
			</li>
		</ul>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>What it does</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>text</code></td>
					<td><code>string</code></td>
					<td>—</td>
					<td>The words. Put a letter in <code>[brackets]</code> if it no longer lights up.</td>
				</tr>
				<tr>
					<td><code>on</code></td>
					<td><code>boolean</code></td>
					<td><code>true</code></td>
					<td>Switches the sign on and off.</td>
				</tr>
			</tbody>
		</table>
		<p>Two CSS variables change its looks: <code>--neon-colour</code> is the light, and <code>--neon-wall</code> is what’s behind it.</p>
	{/snippet}
</ComponentPageShell>

<style>
	h3 {
		margin: 0 0 1rem;
	}

	.street {
		display: flex;
		flex-wrap: wrap;
		gap: 1px;
		margin: 0;
		padding: 0;
		list-style: none;
		border-radius: 0.5rem;
		overflow: hidden;
		background: #000;
		color: #e8e4ee;
	}

	/* One shop each: a brick front, with the sign up on it. */
	li {
		flex: 1 1 17rem;
		min-width: 0;
		display: grid;
		justify-items: center;
		align-content: start;
		gap: 1rem;
		padding: 2.5rem 1rem 2rem;
		font-size: 1rem;
		text-align: center;
		background:
			repeating-linear-gradient(#0000 0 14px, #0005 14px 16px),
			repeating-linear-gradient(90deg, #2a2433 0 38px, #221d2a 38px 40px);
	}

	li :global(.neon) {
		font: 2.25em 'Snell Roundhand', 'Segoe Script', 'Brush Script MT', cursive;
	}

	.chairs { --neon-colour: #21d4fd; }
	.cafe { --neon-colour: #ff5a1f; }

	/* A note taped in the window. */
	p {
		margin: 0;
		padding: 0.5rem 0.8rem;
		background: #f4eed9;
		color: #2b2620;
		rotate: -1.5deg;
	}

	button,
	label {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 2.75rem;
		padding: 0 1rem;
		border: 1px solid #8d8794;
		border-radius: 0.4rem;
		background: #15131a;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	input {
		width: 1.25rem;
		height: 1.25rem;
		accent-color: #ff5a1f;
	}

	button:focus-visible,
	input:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 3px;
	}
</style>
