<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import LiquidGlassCard from '$lib/components/LiquidGlassCard.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/liquidglasscard')!;
</script>

<ComponentPageShell {...shell.props}>
	{#snippet demo()}
		<div class="poster">
			<LiquidGlassCard class="pass" seed={7}>
				<div class="ticket">
					<span>All access</span>
					<h3>Sound<br />Waves</h3>
					<p>Brighton Pier<br />12 July · 18:00</p>
					<span class="serial">SW  —  0042</span>
				</div>
			</LiquidGlassCard>
		</div>
		<p class="hint">Move your pointer over the pass to catch the light. Follow the stripes through the glass.</p>
	{/snippet}
</ComponentPageShell>

<style>
	.poster {
		display: grid;
		place-items: center;
		padding: 3rem 1rem;
		border-radius: 1rem;
		/* The same rings cross the edge of the pass so you can see the blur. */
		background:
			repeating-radial-gradient(ellipse at 6% 90%, transparent 0 18px, #fff7 19px 21px, transparent 22px 32px),
			radial-gradient(ellipse at 92% 12%, #fef08a, #fb7185 30%, transparent 62%),
			linear-gradient(135deg, #172554, #4338ca 40%, #22d3ee);
	}
	.poster :global(.liquid-wrapper) {
		width: min(100%, 18rem);
		min-width: 0;
	}
	.poster :global(.pass) {
		padding: clamp(1rem, 4vw, 2rem);
		border: 1px solid #fffc;
		background: #ffffff52;
	}
	.ticket {
		display: grid;
		gap: 1.5rem;
		color: #101533;
		background: #ffffff70;
		margin: -0.5rem;
		padding: 1rem;
		border-radius: 1rem;
	}
	.ticket span {
		font: 700 0.75rem var(--font-mono, monospace);
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
	.ticket h3 {
		font: 700 clamp(2rem, 6vw, 3.5rem)/0.95 var(--font-display, sans-serif);
		letter-spacing: -0.03em;
	}
	.ticket p {
		font-weight: 600;
		line-height: 1.45;
	}
	.ticket h3, .ticket p {
		margin: 0;
		color: inherit;
	}
	.serial {
		border-top: 1px dashed currentColor;
		padding-top: 1rem;
	}
	.hint {
		margin: 1rem 0 0;
		color: var(--fg-2);
	}
</style>
