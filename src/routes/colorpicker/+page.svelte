<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import ColorPicker from '$lib/components/ColorPicker.svelte';

	const shell = catalogShellPropsForSlug('/colorpicker')!;

	const things = ['front door', 'frame', 'wall'] as const;
	let painting = $state<(typeof things)[number]>('front door');
	let paint = $state({ 'front door': '#3d5a80', frame: '#2f6f5e', wall: '#fbf7ee' });

	// Where each thing is in the photograph, in its own 900 by 1200 pixels.
	const shapes = {
		// The two leaves, less the latch and padlock.
		door: 'M317 263H716L703 978H322ZM482 668H510V662H524V668H570V662H585V684H545V728C553 744 546 756 534 756S515 744 523 728V684H482Z',
		frame: 'M288 218H748L737 1026H289ZM317 263L322 978H703L716 263ZM316 251H453V263H316Z',
		// Round the doorway, the flower pot and the two stone steps.
		wall: 'M0 0H900V930L884 928 872 920 865 914 878 982H752L748 218H288L282 1052H84V1040L0 1018Z'
	};

	// Paints you might really put on an old house.
	const swatches = ['#8c2f39', '#b4532a', '#d9b45b', '#2f6f5e', '#3d5a80', '#6b4a86', '#ec4899', '#9aa3b2', '#fbf7ee'];

	const codeExplanation =
		'ColorPicker stays open. The square is two CSS gradients over the chosen hue, and the hue is a native range input. It remembers the hue while you drag through black, white or grey, which a hex code alone cannot. For a form, forms/ColorField is the smaller choice.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'A11y', 'Theme-aware', 'Zero-deps']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="cp-demo">
			<figure class="room">
				<svg viewBox="0 90 900 1040" role="img" aria-label="An old front door, its frame and the wall around it, each in the colour you choose">
					<!-- The door is blue already, so a grey, lighter copy goes under its paint. -->
					<filter id="cp-undercoat" color-interpolation-filters="sRGB">
						<feColorMatrix type="saturate" values="0" />
						<feComponentTransfer>
							<feFuncR type="linear" slope="1.7" /><feFuncG type="linear" slope="1.7" /><feFuncB type="linear" slope="1.7" />
						</feComponentTransfer>
					</filter>
					<clipPath id="cp-woodwork"><path d="{shapes.door} {shapes.frame}" clip-rule="evenodd" /></clipPath>
					<!-- Keeps only what is greener than it is red: the leaves. -->
					<filter id="cp-leaves" color-interpolation-filters="sRGB">
						<feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -24 24 0 0 0" />
					</filter>
					<clipPath id="cp-plant"><path d="M815 740H900V940H815Z" /></clipPath>
					<image href={asset('/img/photos/door.webp')} width="900" height="1200" />
					<image href={asset('/img/photos/door.webp')} width="900" height="1200" clip-path="url(#cp-woodwork)" filter="url(#cp-undercoat)" />
					<g class="door"><path d={shapes.door} fill={paint['front door']} fill-rule="evenodd" /></g>
					<g class="frame"><path d={shapes.frame} fill={paint.frame} fill-rule="evenodd" /></g>
					<g class="wall"><path d={shapes.wall} fill={paint.wall} /></g>
					<!-- The wall was painted behind the plant, so the leaves go back on top. -->
					<image href={asset('/img/photos/door.webp')} width="900" height="1200" clip-path="url(#cp-plant)" filter="url(#cp-leaves)" />
				</svg>
				<figcaption>Nobody has found the key.</figcaption>
			</figure>

			<div class="easel">
				<div class="things" role="group" aria-label="What to paint">
					{#each things as thing (thing)}
						<button aria-pressed={painting === thing} onclick={() => (painting = thing)}>The {thing}</button>
					{/each}
				</div>
				<div class="cp-demo-stage">
					<ColorPicker bind:value={() => paint[painting], (colour) => (paint[painting] = colour)} {swatches} label="Paint for the {painting}" />
				</div>
				<p class="cp-demo-state">The {painting} is <code>{paint[painting]}</code></p>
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
					<td><code>value</code></td>
					<td><code>string</code></td>
					<td><code>'#3b82f6'</code></td>
					<td>The colour as hex. Bindable.</td>
				</tr>
				<tr>
					<td><code>swatches</code></td>
					<td><code>string[]</code></td>
					<td>curated 12-colour palette</td>
					<td>Preset hex swatches shown beneath the picker. Pass <code>[]</code> to hide the row.</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>'Colour picker'</code></td>
					<td>ARIA label for the overall picker group.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.cp-demo {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 1.5rem;
		width: 100%;
	}
	.room {
		flex: 1 1 18rem;
		margin: 0;
		text-align: center;
	}
	.room svg {
		display: block;
		width: 100%;
		max-width: 26rem;
		margin: 0 auto;
		isolation: isolate; /* The paint mixes with the photograph, not with the page. */
	}
	/* Multiply keeps the cracks, grain and shadows showing through the paint. */
	.door path,
	.frame path,
	.wall path {
		mix-blend-mode: multiply;
	}
	figcaption {
		margin-top: 0.5rem;
		font: italic 1rem/1.4 Georgia, serif;
	}
	.easel {
		flex: 0 1 19rem;
		min-width: 0;
	}
	.things {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-bottom: 0.75rem;
	}
	.things button {
		padding: 0.35rem 0.8rem;
		border: 1px solid currentColor;
		border-radius: 99px;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 0.85rem;
		cursor: pointer;
	}
	.things button[aria-pressed='true'] {
		background: color-mix(in srgb, currentColor 18%, transparent);
		font-weight: 700;
	}
	/* A short phone can't show a big door and the whole picker, so the door gets smaller. */
	@media (max-width: 30rem) and (max-height: 44rem) {
		.cp-demo {
			gap: 0.5rem;
		}
		.room svg {
			height: 7rem;
		}
		figcaption {
			display: none;
		}
		/* One row of buttons leaves more room for the door. */
		.things {
			flex-wrap: nowrap;
			justify-content: center;
			gap: 0.25rem;
			margin-bottom: 0.5rem;
		}
		.things button {
			padding: 0.35rem 0.45rem;
			font-size: 0.75rem;
			white-space: nowrap;
		}
	}
	.cp-demo-state {
		margin: 0.75rem 0 0;
		font-size: 0.85rem;
	}
	.cp-demo-state code {
		font-weight: 700;
	}
</style>
