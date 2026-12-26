<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import PaintChart, { seaside } from '$lib/components/PaintChart.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/paintchart')!;
	const collections = [
		{ label: 'Coast', title: 'A day at the seaside', paints: seaside },
		{ label: 'Town', title: 'The last bus home', paints: [
			{ name: 'Cold Tea', hex: '#CDAE91' },
			{ name: 'Wet Pavement', hex: '#686973' },
			{ name: 'After Hours', hex: '#28243D' },
			{ name: 'Chip Shop Neon', hex: '#FF8892' },
			{ name: 'Brake Lights', hex: '#BE2841' },
			{ name: 'Last Orders', hex: '#652E46' }
		] },
		{ label: 'Garden', title: 'Down the allotment', paints: [
			{ name: 'Daffodil', hex: '#F5CB49' },
			{ name: 'Gooseberry', hex: '#B4C95D' },
			{ name: 'Garden Shed', hex: '#325845' },
			{ name: 'Sweet Pea', hex: '#F8CECD' },
			{ name: 'Rhubarb Fool', hex: '#CA6C88' },
			{ name: 'Damson Jam', hex: '#532A4B' }
		] }
	];
	let selected = $state(0);
</script>

<svelte:head>
	<title>PaintChart — TFE / Svelte Templates</title>
	<meta name="description" content="Browse paint samples and copy a hex value with a click, tap or key press." />
</svelte:head>

<ComponentPageShell {...shell.props}>
	{#snippet demo()}
		<fieldset>
			<legend>Collection</legend>
			{#each collections as collection, i (collection.label)}
				<label>
					<input type="radio" name="collection" value={i} bind:group={selected} />
					{collection.label}
				</label>
			{/each}
		</fieldset>
		{#key selected}
			<PaintChart title={collections[selected].title} paints={collections[selected].paints} />
		{/key}
	{/snippet}
</ComponentPageShell>

<style>
	fieldset { display: flex; flex-wrap: wrap; gap: .5rem 1rem; margin: 0 0 1rem; border: 0; padding: 0; }
	legend { float: left; padding: 0 1rem 0 0; font-weight: 600; line-height: 2.75rem; }
	label { display: inline-flex; align-items: center; min-height: 2.75rem; gap: .4rem; cursor: pointer; }
	input { margin: 0; accent-color: var(--accent); }
</style>
