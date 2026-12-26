<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import WaveformSeekBar from '$lib/components/WaveformSeekBar.svelte';

	const shell = catalogShellPropsForSlug('/waveformseekbar')!;

	let audioEl = $state<HTMLAudioElement>();
	let playNote = $state('');

	function togglePlayback() {
		if (!audioEl) return;
		playNote = '';
		if (audioEl.paused) {
			// play() is refused if the file is missing or the browser blocks it; say so.
			audioEl.play().catch(() => {
				playNote = audioEl?.error
					? 'The audio file could not be loaded, so it cannot play.'
					: 'The browser blocked playback. Press Play again.';
			});
		} else audioEl.pause();
	}

	const sights = [
		{ name: 'The good bit', at: 0.25 },
		{ name: 'The good bit again', at: 0.5 },
		{ name: 'Everyone claps on the wrong beat', at: 0.75 }
	];

	function jumpTo(share: number) {
		if (audioEl?.duration) audioEl.currentTime = audioEl.duration * share;
	}

	const codeExplanation =
		'WaveformSeekBar reads the whole audio file once, keeps the loudest moment in each of 80 slices, and draws them as bars, so you see the shape of the song before pressing play. An invisible range input sits on top: the browser handles clicking, dragging and screen readers. If the file cannot be read, the bars stay flat and seeking still works.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Zero-deps', 'Audio', 'A11y']}
	{codeExplanation}
>
	{#snippet demo()}
		<section class="wfsb-section">
			<h4>One very short tune</h4>
			<p class="wfsb-hint">Tall bars are the loud bits. Click or drag anywhere to jump there.</p>
			<button class="wfsb-chip" onclick={togglePlayback}>Play / Pause</button>

			<audio bind:this={audioEl} src="/audio/sample-tune.mp3" preload="metadata"></audio>
			{#if playNote}
				<p class="wfsb-hint" role="status">{playNote}</p>
			{/if}
			<WaveformSeekBar audio={audioEl} height={96} />
			<div class="wfsb-sights" role="group" aria-label="Places to visit">
				{#each sights as { name, at } (name)}
					<button class="wfsb-chip" onclick={() => jumpTo(at)}>{name}</button>
				{/each}
			</div>
			<p class="wfsb-hint">Keyboard: Tab to the bars, then ←/→ 5s · PgUp/PgDn 30s · Home/End.</p>
		</section>
	{/snippet}
</ComponentPageShell>

<style>
	.wfsb-section {
		margin-block: 1.5rem;
		width: 100%;
		max-width: 680px;
	}
	.wfsb-section h4 {
		margin-block-end: 0.5rem;
	}
	.wfsb-chip {
		margin-block: 0.5rem 1.25rem;
		padding: 0.5rem 1.2rem;
		border: 1px solid currentColor;
		border-radius: 999px;
		background: transparent;
		color: inherit;
		cursor: pointer;
		font-weight: 600;
	}
	.wfsb-sights {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-block-start: 1rem;
	}
	.wfsb-sights .wfsb-chip {
		margin: 0;
		font-size: 0.85rem;
	}
	.wfsb-hint {
		font-size: 0.85rem;
		opacity: 0.75;
		margin-block-start: 0.5rem;
	}
</style>
