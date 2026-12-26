<script lang="ts">
	import PauseButton from '../PauseButton.svelte';
	import AnimatedBeam from '$lib/components/AnimatedBeam.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/animatedbeam')!;

	const photo = (name: string) => `/img/cardstack/${name}.webp`;
	const drawn = (name: string) => `/img/look/${name}.svg`;
	const gold = '#d9b45b';

	const holiday = {
		nodes: [
			{ id: 'sea', x: 8, y: 9, image: photo('ocean-waves'), label: 'Sea' },
			{ id: 'hill', x: 8, y: 30, image: photo('mountain-vista'), label: 'Hill' },
			{ id: 'trees', x: 8, y: 51, image: photo('forest-path'), label: 'Trees' },
			{ id: 'phone', x: 45, y: 30, image: drawn('phone'), label: 'Your phone' },
			{ id: 'cloud', x: 87, y: 14, image: drawn('cloud'), label: 'Never seen again' },
			{ id: 'mum', x: 87, y: 46, image: drawn('letter'), label: 'Mum, 41 times' }
		],
		links: [
			{ from: 'sea', to: 'phone', color: gold },
			{ from: 'hill', to: 'phone', color: gold },
			{ from: 'trees', to: 'phone', color: gold },
			{ from: 'phone', to: 'cloud', color: gold },
			{ from: 'phone', to: 'mum', color: gold }
		]
	};

	const phones = {
		nodes: [
			{ id: 'me', x: 15, y: 16, image: drawn('tin'), label: 'Is it teatime?' },
			{ id: 'you', x: 85, y: 16, image: drawn('tin'), label: 'You missed it' }
		],
		links: [
			{ from: 'me', to: 'you', color: `light-dark(#8a6a1c, ${gold})` },
			{ from: 'you', to: 'me', color: '#b4783c' }
		]
	};

	const codeExplanation =
		"Each line is an SVG path with a few dashes on it: a tail, a glow and a bright spark. CSS moves them along together, and that's the light. Every light sets off at the same moment, so each one lands just as the next one leaves, and the whole picture seems to pass it on. There's no timer, and nothing gets measured.";

	let paused = $state(false);
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'SVG', 'CSS only', 'Diagrams']} {codeExplanation}>
	{#snippet demo()}
		<PauseButton bind:paused />
		<div class="abd">
			<section class="abd-night" data-theme="dark">
				<h3>Where holiday photos go</h3>
				<AnimatedBeam {paused} {...holiday} height={64} />
			</section>
			<section>
				<h3>Two tins and some string</h3>
				<AnimatedBeam {paused} {...phones} height={36} seconds={3} />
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
					<td><code>nodes</code></td>
					<td><code>BeamNode[]</code></td>
					<td>required</td>
					<td>
						The things to join: <code>{'{ id, x, y, icon?, image?, label? }'}</code>. <code>image</code> fills the circle; without one, <code>icon</code> is a letter or two. <code>x</code> goes from 0 to 100, and
						<code>y</code> from 0 to <code>height</code>.
					</td>
				</tr>
				<tr>
					<td><code>links</code></td>
					<td><code>BeamLink[]</code></td>
					<td>required</td>
					<td>Where the light goes: <code>{'{ from, to, color? }'}</code>.</td>
				</tr>
				<tr>
					<td><code>height</code></td>
					<td><code>number</code></td>
					<td><code>40</code></td>
					<td>How tall the picture is. It's always 100 wide.</td>
				</tr>
				<tr>
					<td><code>seconds</code></td>
					<td><code>number</code></td>
					<td><code>2</code></td>
					<td>How long the light takes to get there.</td>
				</tr>
				<tr>
					<td><code>paused</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Holds the light where it is.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.abd {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
	}

	.abd-night {
		padding: clamp(0.75rem, 3vw, 1.5rem);
		border-radius: 0.75rem;
		background: #10151f;
		color: white;
	}

	h3 {
		margin: 0 0 1rem;
		color: inherit;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
	}
</style>
