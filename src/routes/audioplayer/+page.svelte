<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import AudioPlayer from '$lib/components/AudioPlayer.svelte';

	const shell = catalogShellPropsForSlug('/audioplayer')!;

	const codeExplanation =
		'AudioPlayer wraps a hidden native <audio> element and derives every piece of UI state from the element\'s own bindings — playing is $derived(!paused), so the UI can never disagree with the media. play() rejections (autoplay policy) and load errors surface through a role="alert" region instead of failing silently. All colours run through --ap-* custom properties with a prefers-color-scheme: dark flip.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Zero-deps', 'Media', 'A11y', 'Theming']}
	{codeExplanation}
>
	{#snippet demo()}
		<section class="ap-section">
			<h4>Default — metadata + placeholder cover</h4>
			<AudioPlayer
				src="https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
				title="SoundHelix Song 1"
				artist="SoundHelix"
			/>
		</section>

		<section class="ap-section">
			<h4>Variant — looping, eager preload</h4>
			<AudioPlayer
				src="https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
				title="SoundHelix Song 2"
				artist="SoundHelix"
				loop
				preload="auto"
			/>
		</section>

		<section class="ap-section">
			<h4>Variant — custom cover snippet + broken URL (see the error surface)</h4>
			<AudioPlayer src="/audio/does-not-exist.mp3" title="Ghost Track" artist="Nobody">
				{#snippet cover()}
					<div class="ap-custom-cover">🎵</div>
				{/snippet}
			</AudioPlayer>
			<p class="ap-hint">The broken source above demonstrates the role="alert" error state — try it.</p>
		</section>
	{/snippet}
</ComponentPageShell>

<style>
	.ap-section {
		margin-block: 1.5rem;
		max-width: 640px;
	}
	.ap-section h4 {
		margin-block-end: 0.5rem;
	}
	.ap-custom-cover {
		width: 48px;
		height: 48px;
		display: grid;
		place-items: center;
		font-size: 1.5rem;
		border-radius: 0.5rem;
		background: var(--ap-surface, #f3f4f6);
	}
	.ap-hint {
		font-size: 0.85rem;
		opacity: 0.7;
		margin-block-start: 0.5rem;
	}
</style>
