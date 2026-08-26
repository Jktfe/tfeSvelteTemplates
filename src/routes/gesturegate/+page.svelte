<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import GestureGate from '$lib/components/GestureGate.svelte';

	const shell = catalogShellPropsForSlug('/gesturegate')!;

	// Replay keys — remounting resets the gate so the demo can be re-run
	let replayA = $state(0);
	let replayB = $state(0);
	let replayC = $state(0);

	// Playground state
	let playShape = $state<'circle' | 'check' | 'line'>('circle');
	let playTolerance = $state(0.35);
	let playEffect = $state<'frost' | 'fade' | 'shatter'>('frost');
	let playReplay = $state(0);
	let lastOutcome = $state('—');

	const codeExplanation =
		'GestureGate keeps the locked content mounted but veiled (CSS blur + inert), overlays a pointer-capturing canvas, and validates each stroke geometrically on pointerup — closure, winding angle, and roundness CV for circles; chord deviation for lines; direction change for checks. The canvas is a focusable role="button", so Enter/Space unlocks too — the gesture is the fun path, never the only one. Recognition maths are exported from the component module so they unit-test without a DOM.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Zero-deps', 'Canvas', 'A11y', 'Interaction']}
	{codeExplanation}
>
	{#snippet demo()}
		<!-- Live state strip -->
		<p class="gg-state">Last playground outcome: <code>{lastOutcome}</code></p>

		<!-- Interactive playground -->
		<section class="gg-section">
			<h4>Playground — pick a shape, tune the tolerance</h4>
			<div class="gg-controls">
				<div class="gg-row" role="group" aria-label="Gesture shape">
					{#each ['circle', 'check', 'line'] as const as s}
						<button
							class="gg-chip"
							class:active={playShape === s}
							onclick={() => { playShape = s; playReplay += 1; }}
						>{s}</button>
					{/each}
				</div>
				<div class="gg-row" role="group" aria-label="Reveal effect">
					{#each ['frost', 'fade', 'shatter'] as const as fx}
						<button
							class="gg-chip"
							class:active={playEffect === fx}
							onclick={() => { playEffect = fx; playReplay += 1; }}
						>{fx}</button>
					{/each}
				</div>
				<label class="gg-slider">
					Tolerance: <code>{playTolerance.toFixed(2)}</code>
					<input
						type="range"
						min="0.1"
						max="0.6"
						step="0.05"
						bind:value={playTolerance}
					/>
				</label>
				<button class="gg-chip replay" onclick={() => (playReplay += 1)}>↺ Replay</button>
			</div>
			{#key playReplay}
				<div class="gg-stage">
					<GestureGate
						shape={playShape}
						tolerance={playTolerance}
						revealEffect={playEffect}
						onAttempt={(ok) => (lastOutcome = ok ? `✅ ${playShape} accepted` : `❌ ${playShape} rejected — try again`)}
						onUnlock={() => (lastOutcome = `🔓 unlocked (${playShape} / ${playEffect})`)}
					>
						<div class="gg-secret">
							<h5>The vault opens</h5>
							<p>This panel was frosted and inert until your gesture passed the maths.</p>
						</div>
					</GestureGate>
				</div>
			{/key}
		</section>

		<!-- Mounted variants -->
		<section class="gg-section">
			<h4>Variant — circle + frost (the classic)</h4>
			{#key replayA}
				<div class="gg-stage small">
					<GestureGate shape="circle" revealEffect="frost">
						<div class="gg-secret alt"><p>Members-only content, unlocked by a loop.</p></div>
					</GestureGate>
				</div>
			{/key}
			<button class="gg-chip replay" onclick={() => (replayA += 1)}>↺ Replay</button>
		</section>

		<section class="gg-section">
			<h4>Variant — check mark + fade</h4>
			{#key replayB}
				<div class="gg-stage small">
					<GestureGate shape="check" revealEffect="fade" strokeWidth={4}>
						<div class="gg-secret alt"><p>Draw a ✓ to confirm you’re done.</p></div>
					</GestureGate>
				</div>
			{/key}
			<button class="gg-chip replay" onclick={() => (replayB += 1)}>↺ Replay</button>
		</section>

		<section class="gg-section">
			<h4>Variant — line + shatter</h4>
			{#key replayC}
				<div class="gg-stage small">
					<GestureGate shape="line" revealEffect="shatter" strokeColor="#6366f1">
						<div class="gg-secret alt"><p>One confident swipe right (or any straight stroke).</p></div>
					</GestureGate>
				</div>
			{/key}
			<button class="gg-chip replay" onclick={() => (replayC += 1)}>↺ Replay</button>
		</section>

		<p class="gg-note">Keyboard users: Tab to the gate, press <kbd>Enter</kbd> — bypass is first-class.</p>
	{/snippet}
</ComponentPageShell>

<style>
	.gg-state {
		font-size: 0.9rem;
		opacity: 0.85;
	}
	.gg-section {
		margin-block: 1.5rem;
	}
	.gg-section h4 {
		margin-block-end: 0.5rem;
	}
	.gg-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: center;
		margin-block-end: 0.75rem;
	}
	.gg-row {
		display: flex;
		gap: 0.25rem;
	}
	.gg-chip {
		padding: 0.3rem 0.8rem;
		border: 1px solid currentColor;
		border-radius: 999px;
		background: transparent;
		cursor: pointer;
		font-size: 0.85rem;
		opacity: 0.75;
	}
	.gg-chip.active {
		opacity: 1;
		background: color-mix(in srgb, currentColor 12%, transparent);
	}
	.gg-chip.replay {
		margin-block-start: 0.5rem;
	}
	.gg-slider {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.85rem;
	}
	.gg-stage {
		position: relative;
		border: 1px dashed color-mix(in srgb, currentColor 35%, transparent);
		border-radius: 12px;
		min-height: 260px;
	}
	.gg-stage.small {
		min-height: 180px;
		max-width: 480px;
	}
	.gg-secret {
		padding: 2.5rem 2rem;
		text-align: center;
	}
	.gg-secret h5 {
		margin: 0 0 0.5rem;
		font-size: 1.3rem;
	}
	.gg-secret.alt {
		padding: 1.5rem;
	}
	.gg-note {
		margin-block-start: 1rem;
		font-size: 0.85rem;
		opacity: 0.7;
	}
	kbd {
		border: 1px solid currentColor;
		border-radius: 4px;
		padding: 0 0.35em;
		font-size: 0.8em;
	}
</style>
