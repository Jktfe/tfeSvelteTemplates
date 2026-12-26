<script lang="ts">
	import { asset } from '$app/paths';
	import EqualizerBars from '$lib/components/EqualizerBars.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/equalizerbars')!;

	let audio = $state<HTMLAudioElement>();
	let paused = $state(true);
	let news = $state('The band is ready. The band is always ready.');

	async function playOrStop() {
		if (!audio) return;
		if (!paused) {
			audio.pause();
			news = 'Someone booed.';
			return;
		}
		try {
			await audio.play();
			news = 'Live, from behind the sofa.';
		} catch {
			news = "The band didn't turn up. (The tune wouldn't load.)";
		}
	}

	const noises = $state([
		{ name: 'The fridge', on: true },
		{ name: 'Upstairs, moving furniture again', on: true },
		{ name: 'That thing you said in 2009', on: true }
	]);

	const codeExplanation =
		'The browser can tell us how loud each note in a tune is, many times a second. Each bar looks after a few notes, low ones in the middle and high ones at both ends, and grows to match. With no music to listen to, CSS makes the bars dance instead, each at its own speed so they never line up.';
</script>

<svelte:head>
	<title>EqualizerBars — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Audio', 'CSS animation', 'Indicator']} {codeExplanation}>
	{#snippet demo()}
		<div class="demo">
			<section class="stage">
				<h3>Tonight only: three animals</h3>
				<audio bind:this={audio} bind:paused onended={() => (news = 'They will take that as applause.')} src="/audio/sample-tune.mp3" preload="none"></audio>
				<div class="big"><EqualizerBars {audio} bars={16} /></div>
				<p class={['band', { playing: !paused }]} aria-hidden="true">
					{#each ['cat', 'dog', 'sheep'] as player (player)}
						<img src={asset(`/img/photos/${player}.webp`)} alt="" />
					{/each}
				</p>
				<button type="button" onclick={playOrStop}>{paused ? 'Play' : 'Stop'}</button>
				<p role="status">{news}</p>
			</section>

			<section>
				<h3>Noises in the house at 3 a.m.</h3>
				<ul>
					{#each noises as noise (noise.name)}
						<li>
							<span class="small"><EqualizerBars paused={!noise.on} bars={5} /></span>
							<span class="name">{noise.name}</span>
							<button type="button" aria-label="{noise.on ? 'Shush' : 'Wake'}: {noise.name}" onclick={() => (noise.on = !noise.on)}>
								{noise.on ? 'Shush' : 'Wake'}
							</button>
						</li>
					{/each}
				</ul>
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
					<td><code>audio</code></td>
					<td><code>HTMLMediaElement</code></td>
					<td>—</td>
					<td>The <code>&lt;audio&gt;</code> or <code>&lt;video&gt;</code> to listen to.</td>
				</tr>
				<tr>
					<td><code>paused</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Stops the bars moving. The music carries on.</td>
				</tr>
				<tr>
					<td><code>bars</code></td>
					<td><code>number</code></td>
					<td><code>12</code></td>
					<td>How many bars.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.demo {
		display: grid;
		gap: 2rem;
	}

	h3 {
		margin: 0 0 1rem;
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
	}

	button {
		padding: 0.6rem 1.25rem;
		border: 2px solid currentColor;
		border-radius: 999px;
		background: none;
		color: inherit;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	button:focus-visible {
		outline: 3px solid currentColor;
		outline-offset: 3px;
	}

	.stage {
		padding: 1.5rem 1rem;
		border-radius: 1rem;
		background: radial-gradient(circle at 50% 0, #26324a, #10151f 70%);
		color: #f4f1ea;
		text-align: center;
	}
	.big {
		color: #d9b45b;
		font-size: clamp(4.5rem, 22vw, 8rem);
		line-height: 1;
	}
	.band {
		display: flex;
		justify-content: center;
		gap: min(1.5rem, 3vw);
		margin: 1rem 0 1.25rem;
	}
	.band img {
		width: min(5rem, 30%);
		min-width: 0;
		height: auto;
		aspect-ratio: 1;
		border: 2px solid #d9b45b;
		border-radius: 50%;
		object-fit: cover;
	}
	.stage [role='status'] {
		min-height: 3em;
		margin: 1rem 0 0;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
		padding-block: 0.75rem;
	}
	li + li {
		border-top: 1px solid color-mix(in srgb, currentColor 20%, transparent);
	}
	.small {
		color: #a87b2d;
		font-size: 1.75rem;
		line-height: 1;
	}
	.name {
		flex: 1 1 8rem;
		overflow-wrap: anywhere;
	}

	@media (prefers-reduced-motion: no-preference) {
		.playing img {
			animation: bop 0.3s ease-in-out infinite alternate;
		}
		.playing img:nth-child(2) {
			animation-delay: -0.3s;
		}
	}
	@keyframes bop {
		to {
			transform: translateY(-0.5rem) rotate(6deg);
		}
	}
</style>
