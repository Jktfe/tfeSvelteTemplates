<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import WaveformSeekBar from '$lib/components/WaveformSeekBar.svelte';

	const shell = catalogShellPropsForSlug('/waveformseekbar')!;

	let audioEl = $state<HTMLAudioElement>();
	let mode = $state<'waveform' | 'bars'>('waveform');

	const codeExplanation =
		'WaveformSeekBar pipes the audio element through an AnalyserNode and paints live bars to canvas — time-domain (waveform) or frequency-domain (bars). Click/drag seeks via pointer capture; the played region tints from currentTime/duration. Keyboard: arrows ±5s, PageUp/Down ±30s, Home/End to bounds. No Web Audio (or reduced-motion) degrades gracefully: the seek bar and role=slider keyboard model keep working. rAF runs only while playing.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Zero-deps', 'Web Audio', 'Canvas', 'A11y']}
	{codeExplanation}
>
	{#snippet demo()}
		<section class="wfsb-section">
			<h4>Playground — press play, then click/drag the waveform to seek</h4>
			<div class="wfsb-controls">
				<div class="wfsb-row" role="group" aria-label="Render mode">
					{#each ['waveform', 'bars'] as const as m}
						<button class="wfsb-chip" class:active={mode === m} onclick={() => (mode = m)}>{m}</button>
					{/each}
				</div>
				<button class="wfsb-chip" onclick={() => { if (audioEl) { audioEl.paused ? audioEl.play() : audioEl.pause(); } }}>
					Play / Pause
				</button>
			</div>

			<audio bind:this={audioEl} src="https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" preload="metadata"></audio>
			{#if audioEl}
				<WaveformSeekBar audio={audioEl} {mode} height={80} />
			{/if}
			<p class="wfsb-hint">Keyboard: Tab to the waveform, then ←/→ ±5s · PgUp/PgDn ±30s · Home/End. The first click also resumes the suspended AudioContext (browser autoplay policy).</p>
		</section>
	{/snippet}
</ComponentPageShell>

<style>
	.wfsb-section {
		margin-block: 1.5rem;
		max-width: 680px;
	}
	.wfsb-section h4 {
		margin-block-end: 0.5rem;
	}
	.wfsb-controls {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		margin-block-end: 0.75rem;
	}
	.wfsb-row {
		display: flex;
		gap: 0.25rem;
	}
	.wfsb-chip {
		padding: 0.3rem 0.8rem;
		border: 1px solid currentColor;
		border-radius: 999px;
		background: transparent;
		cursor: pointer;
		font-size: 0.85rem;
		opacity: 0.75;
	}
	.wfsb-chip.active {
		opacity: 1;
		background: color-mix(in srgb, currentColor 12%, transparent);
	}
	.wfsb-hint {
		font-size: 0.85rem;
		opacity: 0.7;
		margin-block-start: 0.5rem;
	}
</style>
