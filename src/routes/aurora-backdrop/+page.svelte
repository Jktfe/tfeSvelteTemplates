<script lang="ts">
	import PauseButton from '../PauseButton.svelte';
	import AuroraBackdrop from '$lib/components/AuroraBackdrop.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/aurora-backdrop')!;

	const speeds = [
		{ intensity: 0.6, words: 'In a hurry' },
		{ intensity: 1, words: 'As it comes' },
		{ intensity: 1.8, words: 'Nearly asleep' }
	];

	const codeExplanation =
		'Four layers, each a conic gradient: colours that go round in a circle, like the hands of a clock. They turn at different speeds (8, 13, 19 and 29 seconds) and in different directions, so you never see the same sky twice. Where they overlap, the lighter colour wins. It is all CSS, and it holds still for anybody who has asked for less motion.';

	let paused = $state(false);
</script>

<svelte:head>
	<title>AuroraBackdrop — TFE / Svelte Templates</title>
	<meta
		name="description"
		content={shell.item.description}
	/>
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'CSS-only', 'Ambient', 'Reduced-motion safe']}
	{codeExplanation}
>
	{#snippet demo()}
		<PauseButton bind:paused />
		<div class="ab-stack">
			<section class="ab-frame">
				<div class="ab-sky"><AuroraBackdrop {paused} /></div>
				<h3>The Northern Lights are on</h3>
				<svg viewBox="0 0 600 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
					<path class="ground" d="M0 78q80-40 160-14t150 14 150-24 140 20v80H0z" />
					<path class="ground" d="M268 98V68h64v30zM260 70l40-28 40 28M318 54V40h9v20M294 98V80h12v18" />
					<path class="gold" d="M276 76h10v9h-10zM314 76h10v9h-10zM322 34q-5-5 0-10t0-10" />
				</svg>
				<p>Somebody’s dad is looking for the switch.</p>
			</section>

			<section class="ab-frame">
				<div class="ab-sky"><AuroraBackdrop {paused} palette="dawn" /></div>
				<h3>Good morning</h3>
				<svg viewBox="0 0 600 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
					<path class="ground" d="M0 70q90 10 170 22t150-6 140 4 140-30v99H0z" />
					<path class="ground" d="M246 98 300 44l54 54zM300 44l-14 54M300 44l14 54M300 44l-5-7M300 44l5-7M246 98l-14 5M354 98l14 5" />
					<path class="gold" d="M376 100v-9h16v9zM392 93q7 0 0 6M381 86q-3-4 0-7M387 86q-3-4 0-7" />
				</svg>
				<p>You did say five o’clock.</p>
			</section>

			<section class="ab-frame">
				<div class="ab-sky ab-surface"><AuroraBackdrop {paused} palette="deep" /></div>
				<h3>Two miles down</h3>
				<svg viewBox="0 0 600 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
					<path class="ground" d="M0 104q70-16 150-6t160 2 150-8 140 10v50H0z" />
					<path class="ground" d="M250 58q0-22 26-22h48q32 0 40 22-8 22-40 22h-48q-26 0-26-22ZM250 58l-16-13v26zM288 36V22h22v14M299 22V10h12" />
					<path class="gold" d="M286 58a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM310 58a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM334 58a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" />
				</svg>
				<p>Still getting calls about the car insurance.</p>
			</section>

			<div class="ab-row">
				{#each speeds as { intensity, words } (words)}
					<div class="ab-frame ab-frame--small">
						<div class="ab-sky"><AuroraBackdrop {paused} {intensity} /></div>
						<p>{words}<br /><code>{`intensity={${intensity}}`}</code></p>
					</div>
				{/each}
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
					<td><code>palette</code></td>
					<td><code>'classic' | 'dawn' | 'deep'</code></td>
					<td><code>'classic'</code></td>
					<td>The colours: green and blue, gold and rose, or sea blue.</td>
				</tr>
				<tr>
					<td><code>intensity</code></td>
					<td><code>number</code></td>
					<td><code>1</code></td>
					<td>How slowly it turns. Below 1 is quicker, above 1 is slower.</td>
				</tr>
				<tr>
					<td><code>blur</code></td>
					<td><code>number</code></td>
					<td><code>20</code></td>
					<td>How soft the edges are, in pixels.</td>
				</tr>
				<tr>
					<td><code>class</code></td>
					<td><code>string</code></td>
					<td><code>''</code></td>
					<td>Your own class names, for the outside.</td>
				</tr>
				<tr>
					<td><code>paused</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Holds the colours still.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.ab-stack {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
	}
	.ab-frame {
		position: relative;
		display: grid;
		grid-template-rows: 1fr auto auto;
		min-height: 26rem;
		border-radius: 0.75rem;
		overflow: hidden;
		background: #10151f;
		color: #f4f1ea;
		text-align: center;
	}
	/* Twice as tall as the frame, so the middle of the light sits on the horizon. */
	.ab-sky {
		position: absolute;
		inset: 0 0 -100%;
	}
	/* Under water, the light comes from above. */
	.ab-surface {
		inset: -100% 0 0;
	}
	h3,
	svg,
	.ab-frame p {
		position: relative;
		margin: 0;
	}
	h3 {
		padding: 3rem 1rem 1rem;
		font: 400 clamp(1.75rem, 6vw, 2.75rem) / 1.15 Georgia, serif;
		text-transform: none;
		text-wrap: balance;
		text-shadow: 0 0 1.5rem #10151f;
	}
	svg {
		display: block;
		width: 100%;
		height: 9rem;
		fill: none;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke: #f4f1ea;
	}
	.ground {
		fill: #10151f;
	}
	.gold {
		stroke: #d9b45b;
	}
	.ab-frame p {
		padding: 0.5rem 1rem 1.5rem;
		background: #10151f;
		font: italic 1.125rem / 1.4 Georgia, serif;
	}
	.ab-row {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
		gap: 1rem;
	}
	.ab-frame--small {
		min-height: 14rem;
		grid-template-rows: 1fr;
		align-items: end;
	}
	.ab-frame--small p {
		padding-block: 0.75rem;
	}
	code {
		font-size: 0.8rem;
		font-style: normal;
	}
</style>
