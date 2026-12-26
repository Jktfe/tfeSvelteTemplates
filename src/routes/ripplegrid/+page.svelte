<script lang="ts">
	import { innerHeight } from 'svelte/reactivity/window';
	import RippleGrid from '$lib/components/RippleGrid.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/ripplegrid')!;
	const waves = [
		{ name: 'Circle', mode: 'euclidean', colour: '#40ebce' },
		{ name: 'Diamond', mode: 'manhattan', colour: '#ff80c4' },
		{ name: 'Square', mode: 'chebyshev', colour: '#ffbb50' }
	] as const;
	let selected = $state(0);
	let width = $state(0);
	let wave = $derived(waves[selected]);
	let cols = $derived(Math.max(5, Math.min(17, 2 * Math.floor((width - 37) / 68) + 1)));
	let cellSize = $derived(Math.max(28, Math.floor((width - 3) / cols) - 3));
	let last = $state('');
	let pond: HTMLDivElement;
	let grid = $state<RippleGrid>();

	let height = $state(0);
	let previewed = false;
	$effect(() => {
		if (!height || !innerHeight.current || previewed) return;
		// On a short landscape screen the whole grid may never fit.
		const threshold = Math.min(.6, .7 * innerHeight.current / height);
		const observer = new IntersectionObserver(([entry]) => {
			if (entry.intersectionRatio < threshold || previewed) return;
			previewed = true;
			observer.disconnect();
			grid?.preview();
		}, { threshold });
		observer.observe(pond);
		return () => observer.disconnect();
	});
</script>

<svelte:head>
	<title>RippleGrid — TFE / Svelte Templates</title>
	<meta name="description" content="Tap tiles to send ripples of coloured light across a grid. Try circles, diamonds and squares." />
</svelte:head>

<ComponentPageShell {...shell.props}>
	{#snippet demo()}
		<div class="rg-demo">
			<h2>Make waves</h2>
			<p>Tap a tile to start a ripple. <span>Try two corners in quick succession.</span></p>
			<fieldset>
				<legend>Wave shape</legend>
				{#each waves as shape, i (shape.mode)}
					<label>
						<input type="radio" name="shape" value={i} bind:group={selected} onchange={() => (last = '')} />
						{shape.name}
					</label>
				{/each}
			</fieldset>
			<div class="pond" bind:this={pond} bind:clientHeight={height}>
				<div bind:clientWidth={width}>
					{#key selected}
						<RippleGrid bind:this={grid} {cols} rows={9} {cellSize} gap={3}
							colour={wave.colour} distanceMode={wave.mode}
							onRipple={({ row, col }) => (last = `${wave.name} · Row ${row + 1}, column ${col + 1}`)} />
					{/key}
				</div>
			</div>
			<p role="status">
				{#if last}
					{last}
				{:else}
					Use the arrow keys to move and Space to start a ripple.
				{/if}
			</p>
		</div>
	{/snippet}
</ComponentPageShell>

<style>
	.rg-demo { max-width: 40rem; margin: auto; color: var(--fg-1); }
	h2 { margin: 0; font: 500 2rem/1.1 Georgia, serif; }
	p { margin: .5rem 0; }
	fieldset { position: relative; display: flex; flex-wrap: wrap; gap: .25rem; margin: 0 0 .75rem; padding: 0; border: 0; min-width: 0; }
	legend { position: absolute; clip-path: inset(50%); }
	label {
		display: inline-flex;
		align-items: center;
		gap: .35rem;
		border: 1px solid var(--border);
		border-radius: 2rem;
		padding: 0 .7rem;
		min-height: 44px;
		font-size: .875rem;
		cursor: pointer;
	}
	label:has(:checked) { color: white; background: #153055; }
	input { margin: 0; accent-color: #00766c; }
	@media (prefers-reduced-motion: reduce) {
		p span { display: none; }
	}
	.pond { background: #091731; border-radius: 1rem; padding: clamp(.4rem, 2%, 1rem); }
	.pond > div { display: flex; justify-content: center; }
	[role=status] { color: var(--fg-2); font-size: .9rem; }
</style>
