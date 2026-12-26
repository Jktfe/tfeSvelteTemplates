<script lang="ts">
	import { onMount } from 'svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import GlobePresence from '$lib/components/GlobePresence.svelte';

	const shell = catalogShellPropsForSlug('/globepresence')!;
	const cities = [
		{ id: 'Europe/London', name: 'London', lat: 51.5, long: -.12 },
		{ id: 'America/Los_Angeles', name: 'San Francisco', lat: 37.77, long: -122.4 },
		{ id: 'America/Sao_Paulo', name: 'São Paulo', lat: -23.55, long: -46.63 },
		{ id: 'Africa/Johannesburg', name: 'Cape Town', lat: -33.92, long: 18.42 },
		{ id: 'Asia/Tokyo', name: 'Tokyo', lat: 35.68, long: 139.65 },
		{ id: 'Australia/Sydney', name: 'Sydney', lat: -33.87, long: 151.21 }
	];
	const clocks = cities.map(city => new Intl.DateTimeFormat('en-GB', {
		timeZone: city.id, hour: '2-digit', minute: '2-digit'
	}));
	let now = $state<Date>();
	let globe: GlobePresence;
	let spinning = $state(true);
	let reduced = $state(false);
	let light = $state(false);

	onMount(() => {
		const motion = matchMedia('(prefers-reduced-motion: reduce)');
		const update = () => (reduced = motion.matches);
		update();
		motion.addEventListener('change', update);
		now = new Date();
		const timer = setInterval(() => (now = new Date()), 10000);
		return () => {
			clearInterval(timer);
			motion.removeEventListener('change', update);
		};
	});
</script>

<svelte:head>
	<title>GlobePresence — TFE / Svelte Templates</title>
	<meta name="description" content="Turn a dotted globe to find six cities and see the local time in each." />
</svelte:head>

<ComponentPageShell {...shell.props}>
	{#snippet demo()}
		<div class="globe-demo">
			<h2>Around the clock</h2>
			<p>Drag the globe or choose a city to bring it into view.</p>
			<GlobePresence bind:this={globe} markers={cities} autoRotate={spinning}
				rotationSpeed={.0018} theme={light ? 'light' : 'dark'} />
			<div class="tools">
				{#if !reduced}
					<button type="button" onclick={() => (spinning = !spinning)}>{spinning ? 'Pause' : 'Resume'} rotation</button>
				{/if}
				<button type="button" onclick={() => (light = !light)}>{light ? 'Night' : 'Day'} view</button>
			</div>
			<div class="cities">
				{#each cities as city, i (city.id)}
					<button type="button" onclick={() => {
						spinning = false;
						globe.turnTo(city.long);
					}}>
						{city.name} <span>{now ? clocks[i].format(now) : '–'}</span>
					</button>
				{/each}
			</div>
		</div>
	{/snippet}
</ComponentPageShell>

<style>
	.globe-demo { max-width: 28rem; margin: auto; color: var(--fg-1); }
	h2 { margin: 0; font: 500 2rem/1.1 Georgia, serif; }
	p { margin: .5rem 0 1rem; }
	/* Small enough to keep the globe on screen when you press a city, even on a small phone. */
	.cities { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 7.5rem), 1fr)); gap: .4rem; }
	.tools { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; margin: .7rem 0; }
	button {
		padding: .5rem .8rem;
		color: inherit;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: .6rem;
		font: 500 .9rem/1.3 system-ui;
		min-height: 44px;
		cursor: pointer;
		overflow-wrap: anywhere;
	}
	.tools button { border-radius: 2rem; }
	.cities button { display: flex; flex-wrap: wrap; gap: 0 .4rem; justify-content: space-between; align-items: center; }
	span { font-variant-numeric: tabular-nums; color: var(--fg-2); }
	button:is(:hover,:focus-visible) { border-color: var(--accent); }
</style>
