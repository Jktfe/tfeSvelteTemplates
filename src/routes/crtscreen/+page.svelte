<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import CRTScreen, { type ProfileName } from '$lib/components/CRTScreen.svelte';

	const shell = catalogShellPropsForSlug('/crtscreen')!;
	const pages = [
		{
			name: 'News',
			number: 101,
			headline: 'Moon found behind station',
			story:
				'Staff at the Lost Property Office have received a claim from June. Her photograph shows an empty bucket. She says it was taken at noon.'
		},
		{
			name: 'Travel',
			number: 202,
			headline: 'Library closed to shipping',
			story:
				'A schooner on the third floor is waiting for a favourable wind. Readers for the history section should take the stairs and turn to port.'
		},
		{
			name: 'Weather',
			number: 303,
			headline: 'Unusually dark tonight',
			story:
				'The moon is still in the bucket. Clear spells are expected as soon as somebody takes the lid off.'
		}
	];
	let current = $state.raw(pages[0]);
	let profile = $state<ProfileName>('broadcast');
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'CSS', 'Teletext']}
	codeExplanation="The glass is a pair of gradients behind the words. Only the faint band moves. Try selecting a headline or following the link through it."
>
	{#snippet demo()}
		<div class="receiver">
			<CRTScreen {profile} roll>
				<header><strong>LOSTFAX</strong><span>P{current.number}</span></header>
				<div class="stripe" aria-hidden="true"></div>
				<div class="channels">
					{#each pages as item (item.number)}
						<button type="button" aria-pressed={current === item} onclick={() => (current = item)}
							>{item.name}</button
						>
					{/each}
				</div>
				<article aria-live="polite">
					<h2>{current.headline}</h2>
					<p>{current.story}</p>
				</article>
				<a href="/floatingdock">Lost Property Office →</a>
			</CRTScreen>
			<label
				>Screen colour
				<select bind:value={profile}>
					<option value="broadcast">White</option>
					<option value="amber">Amber</option>
					<option value="green">Green</option>
				</select>
			</label>
		</div>
	{/snippet}
</ComponentPageShell>

<style>
	.receiver {
		max-width: 38rem;
		margin: auto;
		overflow-wrap: anywhere;
		container-type: inline-size;
	}
	header,
	.channels,
	label {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.25rem;
	}
	strong {
		font-size: clamp(1rem, 9cqi, 3rem);
		font-weight: 900;
		letter-spacing: 0.05em;
		line-height: 1.2;
	}
	.stripe {
		height: 0.5rem;
		background: linear-gradient(
			to right,
			#ff6161 25%,
			#f7d549 25% 50%,
			#78efa2 50% 75%,
			#6cbafa 75%
		);
		margin: 0.75rem 0;
	}
	button,
	select {
		min-height: 44px;
		cursor: pointer;
		font: inherit;
		color: inherit;
		max-width: 100%;
	}
	button {
		padding: 0.2rem 0.35rem;
		background: transparent;
	}
	button[aria-pressed='true'] {
		text-decoration: underline 0.15em;
		text-underline-offset: 0.3em;
		font-weight: bold;
	}
	button:focus-visible,
	a:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}
	article {
		margin: 1rem 0;
		border-block: 1px dashed;
		padding: 1rem 0;
	}
	h2 {
		font:
			700 clamp(1rem, 5cqi, 1.65rem)/1.25 ui-monospace,
			monospace;
		margin: 0 0 0.5rem;
		text-transform: uppercase;
		color: inherit;
	}
	p {
		margin: 0;
	}
	a {
		color: inherit;
		text-decoration: underline;
	}
	label {
		margin-top: 1rem;
		justify-content: flex-end;
		gap: 0.75rem;
	}
	select {
		border: 1px solid;
		border-radius: 0.35rem;
		padding: 0.25rem;
		background: var(--surface);
	}
	@media (forced-colors: active) {
		.stripe {
			background: CanvasText;
		}
	}
</style>
