<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import Spinner from '$lib/components/Spinner.svelte';

	const shell = catalogShellPropsForSlug('/spinner')!;

	// A slow cat and a quick save, to show that something quick never flashes.
	let saving = $state('');
	let answer = $state('');
	function save(which: string, ms: number) {
		if (saving) return;
		saving = which;
		answer = '';
		setTimeout(() => {
			saving = '';
			if (which === 'slow') answer = 'The cat said no.';
		}, ms);
	}
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Loading', 'CSS-only', 'Theme-aware']}
	codeExplanation="Three balls, each with two CSS animations: one carries it across and back, the other throws it up. The balls stay hidden for 300ms but keep their space, so a quick load never flashes and nothing jumps. A status starts empty and gets its words after the same wait, so there is news to announce."
>
	{#snippet demo()}
		<div class="sp-stack">
			<section class="sp-stage">
				<div class="sp-act">
					<span><Spinner label="Fetching your socks" /></span>
					<svg viewBox="0 0 120 84" aria-hidden="true">
						<path d="M30 14l-3 60q33 10 66 0l-3-60" />
						<path class="band" d="M30 20q30 8 60 0l1 12q-31 9-62 0z" />
						<path d="M112 12a52 9 0 1 1-104 0 52 9 0 0 1 104 0ZM90 12a30 4 0 1 1-60 0 30 4 0 0 1 60 0Z" />
					</svg>
				</div>
				<h3>Fetching your socks</h3>
				<p>One of them has always just left.</p>
			</section>

			<section class="sp-card">
				<h3 class="sp-h3">Any size, any colour</h3>
				<p class="sp-row">
					<span style="font-size: 1rem"><Spinner label="" /></span>
					<span style="font-size: 2rem; color: #a87b2d"><Spinner label="" /></span>
					<span style="font-size: 3.5rem; color: #7d2e22"><Spinner label="" /></span>
				</p>
			</section>

			<section class="sp-card">
				<h3 class="sp-h3">In a button</h3>
				<p class="sp-row">
					<button type="button" class="sp-button" aria-disabled={!!saving} onclick={() => save('slow', 4000)}>
						{#if saving === 'slow'}<Spinner label="" /> Asking the cat…{:else}Ask the cat{/if}
					</button>
					<button type="button" class="sp-button" aria-disabled={!!saving} onclick={() => save('quick', 150)}>
						{#if saving === 'quick'}<Spinner label="" /> Saving…{:else}Quick save (no juggling){/if}
					</button>
				</p>
				<p class="sp-answer" role="status">{answer}</p>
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
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>'Loading'</code></td>
					<td>What a screen reader hears. Use <code>''</code> if the words are already on the page.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.sp-stack { display: grid; gap: 16px; }
	.sp-card {
		display: grid;
		gap: 12px;
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
	}
	/* Three gold balls, out of a hat. */
	.sp-stage {
		padding: 2rem 1rem;
		border-radius: 0.75rem;
		background: #10151f;
		color: #f4f1ea;
		text-align: center;
	}
	.sp-act {
		position: relative;
		width: 11rem;
		margin: 0 auto 1.25rem;
		padding-top: 5.5rem;
	}
	.sp-act span {
		position: absolute;
		inset: 0 0 auto;
		color: #d9b45b;
		font-size: 3.75rem;
	}
	svg {
		position: relative;
		display: block;
		width: 100%;
		fill: none;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke: #f4f1ea;
	}
	.band { fill: #d9b45b; stroke: none; }
	.sp-stage h3 { margin: 0; font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif; text-transform: none; }
	.sp-stage p { margin: 0.5rem 0 0; text-wrap: balance; }
	.sp-h3 { margin: 0; font: 400 1.375rem / 1.2 Georgia, serif; text-transform: none; }
	.sp-row {
		display: flex;
		flex-wrap: wrap;
		gap: 1.5rem;
		align-items: center;
		margin: 0;
	}
	.sp-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-width: 14rem;
		min-height: 44px;
		padding: 10px 18px;
		border: 1px solid #d9b45b;
		border-radius: var(--r-2);
		background: #10151f;
		color: #d9b45b;
		font: 500 14px var(--font-sans);
		cursor: pointer;
	}
	.sp-answer { margin: 0; min-height: 1.5em; }
	.sp-button[aria-disabled='true'] { cursor: progress; }
</style>
