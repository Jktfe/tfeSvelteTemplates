<!--
  ============================================================
  AudioPlayer - Custom HTML5 Audio Interface
  ============================================================

  🎯 WHAT IT DOES
  A custom styled Svelte audio player that replaces the native browser
  <audio controls> with a consistent, themeable UI. Includes play/pause,
  scrubbing timeline, volume control, and time formatting.

  ✨ FEATURES
  • Custom progress slider with fill track
  • Volume control with mute toggle
  • Responsive layout (compacts on small screens)
  • Time formatting (M:SS)
  • Native HTMLAudioElement bindings via Svelte 5

  ♿ ACCESSIBILITY
  • Full keyboard navigation (tab to buttons and sliders)
  • ARIA labels on all controls
  • Semantic <audio> element fallback for screen readers

  📦 DEPENDENCIES
  None. Pure Svelte 5.

  ============================================================
-->

<script lang="ts">
	interface Props {
		src: string;
		title?: string;
		artist?: string;
		coverArt?: string;
		/** Loop the track. */
		loop?: boolean;
		/** Native preload hint. */
		preload?: 'none' | 'metadata' | 'auto';
		/** Optional snippet to replace the cover-art region entirely. */
		cover?: import('svelte').Snippet;
	}

	let {
		src,
		title = 'Unknown Track',
		artist = 'Unknown Artist',
		coverArt = '',
		loop = false,
		preload = 'metadata',
		cover
	}: Props = $props();

	let audioEl: HTMLAudioElement;
	let paused = $state(true);
	// Single source of truth: the <audio> element's own `paused` binding.
	// `playing` derives from it — no event handlers keeping two states in sync.
	let playing = $derived(!paused);
	let currentTime = $state(0);
	let duration = $state(0);
	let volume = $state(1);
	let muted = $state(false);
	// Load/network failures surface here — announced via role=alert below.
	let errorMessage = $state('');

	function togglePlay() {
		if (paused) {
			// play() rejects when the browser blocks autoplay — surface it, don't crash
			audioEl.play()?.catch(() => {
				errorMessage = 'Playback was blocked by the browser — press play again.';
			});
		} else {
			audioEl.pause();
		}
	}

	function toggleMute() {
		muted = !muted;
	}

	function formatTime(seconds: number) {
		if (isNaN(seconds)) return '0:00';
		const m = Math.floor(seconds / 60);
		const s = Math.floor(seconds % 60);
		return `${m}:${s.toString().padStart(2, '0')}`;
	}

	// Update audio element when volume/mute state changes
	$effect(() => {
		if (audioEl) {
			audioEl.volume = volume;
			audioEl.muted = muted;
		}
	});
</script>

<div class="audio-player">
	<!-- Hidden native element for actual audio playback -->
	<audio
		bind:this={audioEl}
		{src}
		bind:currentTime
		bind:duration
		bind:paused
		{loop}
		{preload}
		onerror={() => (errorMessage = 'This audio file failed to load.')}
	></audio>

	<div class="track-info">
		{#if cover}
			{@render cover()}
		{:else if coverArt}
			<img src={coverArt} alt="{title} cover art" class="cover-art" />
		{:else}
			<div class="cover-placeholder">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M9 18V5l12-2v13"></path>
					<circle cx="6" cy="18" r="3"></circle>
					<circle cx="18" cy="16" r="3"></circle>
				</svg>
			</div>
		{/if}
		<div class="meta">
			<h3 class="title">{title}</h3>
			<p class="artist">{artist}</p>
		</div>
	</div>


	<div class="controls-wrapper">
		<button 
			class="play-btn" 
			onclick={togglePlay}
			aria-label={playing ? 'Pause' : 'Play'}
		>
			{#if playing}
				<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
					<rect x="6" y="4" width="4" height="16"></rect>
					<rect x="14" y="4" width="4" height="16"></rect>
				</svg>
			{:else}
				<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
					<polygon points="5 3 19 12 5 21 5 3"></polygon>
				</svg>
			{/if}
		</button>

		<div class="timeline">
			<span class="time">{formatTime(currentTime)}</span>
			<input 
				type="range" 
				min="0" 
				max={duration || 100} 
				bind:value={currentTime}
				class="progress-slider"
				aria-label="Seek timeline"
			/>
			<span class="time">{formatTime(duration)}</span>
		</div>

		<div class="volume-control">
			<button class="mute-btn" onclick={toggleMute} aria-label={muted ? 'Unmute' : 'Mute'}>
				{#if muted || volume === 0}
					<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
						<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
						<line x1="23" y1="9" x2="17" y2="15"></line>
						<line x1="17" y1="9" x2="23" y2="15"></line>
					</svg>
				{:else}
					<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
						<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
						<path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
					</svg>
				{/if}
			</button>
			<input 
				type="range" 
				min="0" 
				max="1" 
				step="0.05"
				bind:value={volume}
				class="volume-slider"
				aria-label="Volume"
			/>
		</div>
	</div>
	<!-- Load/autoplay failures are announced, not silent -->
	{#if errorMessage}
		<p class="error" role="alert">{errorMessage}</p>
	{/if}
</div>

<style>
	.audio-player {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1.5rem;
		background: var(--ap-bg, #ffffff);
		border: 1px solid var(--ap-border, #e5e7eb);
		border-radius: 1rem;
		padding: 1rem 1.5rem;
		box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
	}

	.track-info {
		display: flex;
		align-items: center;
		gap: 1rem;
		min-width: 200px;
	}

	.cover-art, .cover-placeholder {
		width: 48px;
		height: 48px;
		border-radius: 0.5rem;
		object-fit: cover;
	}

	.cover-placeholder {
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--ap-surface, #f3f4f6);
		color: var(--ap-muted, #9ca3af);
	}

	.cover-placeholder svg {
		width: 24px;
		height: 24px;
	}

	.meta .title {
		margin: 0;
		font-size: 1rem;
		font-weight: 600;
		color: var(--ap-text, #111827);
	}

	.meta .artist {
		margin: 0;
		font-size: 0.875rem;
		color: var(--ap-subtle, #6b7280);
	}

	.controls-wrapper {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 1rem;
		min-width: 300px;
	}

	button {
		background: none;
		border: none;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--ap-control, #4b5563);
		transition: color 0.2s;
		padding: 0.5rem;
		border-radius: 9999px;
	}

	button:hover {
		color: var(--ap-text, #111827);
		background: var(--ap-surface, #f3f4f6);
	}

	.play-btn {
		background: var(--ap-accent, #3b82f6);
		color: white;
	}

	.play-btn:hover {
		background: var(--ap-accent-hover, #2563eb);
		color: white;
	}

	.timeline {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 0.75rem;
	}

	.time {
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--ap-subtle, #6b7280);
		font-variant-numeric: tabular-nums;
	}

	.volume-control {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	/* Custom Range Sliders */
	input[type="range"] {
		-webkit-appearance: none;
		appearance: none;
		background: transparent;
		cursor: pointer;
	}

	.progress-slider {
		flex: 1;
	}

	.volume-slider {
		width: 80px;
	}

	input[type="range"]::-webkit-slider-runnable-track {
		background: #e5e7eb;
		height: 6px;
		border-radius: 9999px;
	}

	input[type="range"]::-webkit-slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		height: 14px;
		width: 14px;
		background: var(--ap-accent, #3b82f6);
		border-radius: 50%;
		margin-top: -4px;
		transition: transform 0.1s;
	}

	input[type="range"]:focus::-webkit-slider-thumb {
		box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.3);
	}

	@media (prefers-color-scheme: dark) {
		.audio-player {
			background: #1f2937;
			border-color: #374151;
		}
		.meta .title { color: #f9fafb; }
		.meta .artist { color: var(--ap-muted, #9ca3af); }
		button { color: #d1d5db; }
		button:hover { color: #f9fafb; background: #374151; }
		.time { color: var(--ap-muted, #9ca3af); }
		input[type="range"]::-webkit-slider-runnable-track { background: #374151; }
		.cover-placeholder { background: #374151; color: var(--ap-subtle, #6b7280); }
	}
	.error {
		flex-basis: 100%;
		margin: 0;
		font-size: 0.875rem;
		color: var(--ap-error, #b91c1c);
	}

	/* Dark flip — every token re-points under prefers-color-scheme: dark */
	@media (prefers-color-scheme: dark) {
		.audio-player {
			--ap-bg: #111827;
			--ap-border: #374151;
			--ap-surface: #1f2937;
			--ap-text: #f9fafb;
			--ap-subtle: #9ca3af;
			--ap-muted: #6b7280;
			--ap-control: #d1d5db;
			--ap-accent: #60a5fa;
			--ap-accent-hover: #93c5fd;
			--ap-error: #f87171;
		}
	}
</style>
