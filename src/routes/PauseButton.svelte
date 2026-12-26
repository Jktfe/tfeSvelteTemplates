<!--
  PauseButton — stops and starts everything that moves in a demo.
  Our demo pages share it: <PauseButton bind:paused />
-->
<script lang="ts">
	let { paused = $bindable() }: { paused: boolean } = $props();
</script>

<button type="button" onclick={() => (paused = !paused)}>
	<svg viewBox="0 0 24 24" aria-hidden="true"><path d={paused ? 'M7 4l13 8-13 8z' : 'M6 4h4v16H6zM14 4h4v16h-4z'} /></svg>
	{paused ? 'Play' : 'Pause'}
</button>

<style>
	button {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: max-content;
		min-height: 44px; /* Big enough for a thumb. */
		margin-bottom: 1rem;
		padding: 0 1rem;
		border: 1px solid currentColor;
		border-radius: 0.5rem;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	svg {
		width: 1rem;
		fill: currentColor;
	}
	button:focus-visible {
		outline: 3px solid currentColor;
		outline-offset: 2px;
	}
	/* There's nothing to pause. */
	@media (prefers-reduced-motion: reduce) {
		button {
			display: none;
		}
	}
</style>
