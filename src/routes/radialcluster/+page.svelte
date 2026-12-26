<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import RadialCluster from '$lib/components/RadialCluster.svelte';
	import '../chart-demo.css';

	const shell = catalogShellPropsForSlug('/radialcluster')!;
	const codeExplanation = 'Each theme shows eight cat names. The shortlist puts two names from each theme on an outer ring. Use − and + to hide and show the rings.';
	const branches = [
		{ name: 'Food', colour: '#d46631', names: ['Pickle', 'Toast', 'Bean', 'Waffle', 'Fig', 'Miso', 'Crumpet', 'Peach'] },
		{ name: 'Plants', colour: '#149574', names: ['Ivy', 'Fern', 'Basil', 'Clover', 'Poppy', 'Olive', 'Willow', 'Mint'] },
		{ name: 'Space', colour: '#8b71ed', names: ['Nova', 'Orbit', 'Mars', 'Cosmo', 'Luna', 'Pluto', 'Comet', 'Lyra'] }
	];
	const shortlist = {
		name: 'Cat',
		children: branches.map(branch => ({
			name: branch.name,
			children: branch.names.slice(0, 2).map(name => ({ name }))
		}))
	};
	let branch = $state.raw<typeof branches[number] | null>(branches[0]);
	let size = $state(420);
	// Give the second ring room, then let the SVG scale down to the phone.
	const diameter = $derived(branch ? size : Math.max(310, size));
	const fontSize = $derived(size < 330 ? '14px' : '18px');
	const tree = $derived(branch ? { name: branch.name, children: branch.names.map(name => ({ name })) } : shortlist);
</script>

<ComponentPageShell
	{...shell.props}
	{codeExplanation}
	tags={['Svelte 5', 'SVG', 'Zero deps', 'Hierarchy']}
>
	{#snippet demo()}
		<div class="chart-story">
			<h3>What shall we call the cat?</h3>
			<p>{#if branch}
					Pick a theme or see the shortlist. Try shouting your favourite out of the back door.
				{:else}
					Two favourites from each theme. Use − to hide the names and + to bring them back.
				{/if}</p>
			<div class="choices" role="group" aria-label="Name ideas">
				{#each branches as option (option.name)}
					<button type="button" aria-pressed={branch === option} onclick={() => branch = option}>{option.name}</button>
				{/each}
				<button type="button" aria-pressed={branch === null} onclick={() => branch = null}>Shortlist</button>
			</div>
			<div class="names" bind:clientWidth={size} style:--cluster-link={branch?.colour ?? '#8b71ed'}
				style:--cluster-leaf="var(--cluster-link)" style:--rc-size={!branch && size < 310 ? '17px' : fontSize}>
				{#key branch}
					<RadialCluster data={tree} width={diameter} height={diameter} rotateLabels={false} />
				{/key}
			</div>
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
					<td><code>data</code></td>
					<td><code>RadialClusterNode</code></td>
					<td>required</td>
					<td>Hierarchical data with <code>name</code> and optional <code>children</code>.</td>
				</tr>
				<tr>
					<td><code>width</code> / <code>height</code></td>
					<td><code>number</code></td>
					<td><code>800</code></td>
					<td>Container size in pixels.</td>
				</tr>
				<tr>
					<td><code>showLabels</code> / <code>rotateLabels</code></td>
					<td><code>boolean</code></td>
					<td><code>true</code></td>
					<td>Toggle text labels and radial rotation.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.names {
		--rc-radius: 4px;
		--rc-width: 3;
		--rc-opacity: 0.75;
		width: min(100%, 420px);
		margin: auto;
		background: radial-gradient(circle, color-mix(in srgb, var(--accent) 9%, transparent), transparent 70%);
	}
</style>
