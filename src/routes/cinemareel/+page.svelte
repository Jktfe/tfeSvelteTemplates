<script lang="ts">
	import { asset } from '$app/paths';
	import CinemaReel from '$lib/components/CinemaReel.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/cinemareel')!;

	const still = (file: string, alt: string, title: string, text: string) => ({ src: asset(`/img/cardstack/${file}.webp`), alt, title, text });
	const holiday = [
		still('mountain-vista', 'Mountains above the clouds at sunrise', 'The mountain, before anyone was up', 'It was never this quiet again.'),
		still('desert-dunes', 'Red rock towers in a desert', 'The desert, looking for the car', 'It was behind the big rock.'),
		still('ocean-waves', 'A wave breaking on a beach, from above', 'The sea, taking the picnic', 'It came back for the crisps.'),
		still('forest-path', 'A path through tall trees', 'The forest, on a short cut', 'Four hours.'),
		still('northern-lights', 'Green and purple lights in the night sky', 'The sky, showing off', 'Dad was looking at the map.')
	];
</script>

<svelte:head>
	<title>CinemaReel — TFE / Svelte Templates</title>
	<meta name="description" content="A dark cinema for your photographs. A spotlight finds each one as you scroll, and then it lights up. All CSS." />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Photos', 'Scroll-driven', 'Zero dependencies']}
	codeExplanation="Over each picture lies a big dark sheet with a round hole in it. Scrolling moves the sheet, so the light swings about, and then makes it grow, until the hole is bigger than the picture."
>
	{#snippet demo()}
		<h3>The family holiday, a film in five parts</h3>
		<p>Keep scrolling. Somebody’s working the lights.</p>
		<div class="cinema"><CinemaReel stills={holiday} /></div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>stills</code></td><td><code>CinemaReelStill[]</code></td><td>required</td><td>Your pictures, in order. Each has <code>src</code> and <code>alt</code>, and may have a <code>title</code> and some <code>text</code>.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	h3 {
		margin: 0;
	}
	p {
		margin: 0.25rem 0 1.25rem;
	}
	.cinema {
		overflow: clip;
		border-radius: var(--r-2);
	}
</style>
