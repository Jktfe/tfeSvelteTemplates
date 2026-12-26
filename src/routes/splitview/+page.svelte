<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import SplitView from '$lib/components/SplitView.svelte';
	const shell = catalogShellPropsForSlug('/splitview')!;
	const letters = [
		{
			from: 'June',
			subject: 'That’s my moon',
			body: 'I left it in a bucket behind the station. The photograph was taken at noon, which is why the bucket looks empty. Please keep the lid on until I get there.'
		},
		{
			from: 'Dad',
			subject: 'Toolbox key',
			body: 'Please stop suggesting I look inside the toolbox. I would love to. That’s why I need the key.'
		},
		{
			from: 'Alan',
			subject: 'Re the schooner',
			body: 'I can collect on Thursday. Could you open the library window and let me know which way the wind is blowing?'
		}
	];
	let letter = $state.raw(letters[0]);
	let stacked = $state(false);
	let share = $state(40);
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>
<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Layout', 'Keyboard']}
	codeExplanation="Both panes share the space left after the divider. The slider and the layout use the same percentage. In a narrow column the letters follow the inbox, so you can scroll the page in one go."
>
	{#snippet demo()}
		<div class="office">
			<p>Lost Property Office · Incoming claims</p>
			<div class="layout">
				<label><input type="checkbox" bind:checked={stacked} /> Put the inbox on top</label>
				<span>Inbox share {share}%</span>
			</div>
			<section aria-label="Lost property claims">
				<SplitView
					orientation={stacked ? 'vertical' : 'horizontal'}
					bind:primarySize={share}
					ariaLabel={stacked ? 'Inbox height' : 'Inbox width'}
				>
					{#snippet primary()}
						{#each letters as item (item.from)}
							<button type="button" aria-pressed={item === letter} onclick={() => (letter = item)}
								><strong>{item.from}</strong>{item.subject}</button
							>
						{/each}
					{/snippet}
					{#snippet secondary()}
						<article aria-live="polite">
							<h2>{letter.subject}</h2>
							{letter.body}
							<p>{letter.from}</p>
							{#if letter === letters[0]}
								<figure>
									<svg viewBox="0 0 160 110" role="img" aria-label="An empty bucket standing in bright sunshine">
										<path class="gold" d="M142 22a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM133 6V3M133 41v-3M117 22h-3M152 22h-3M122 11l-2-2M144 33l2 2M144 11l2-2M122 33l-2 2" />
										<path d="M110 46a30 6 0 1 1-60 0 30 6 0 0 1 60 0ZM50 46l8 46q22 8 44 0l8-46M53 62q27 8 54 0M50 46C46 4 114 4 110 46" />
										<path class="gold" d="M104 92h36M112 97h20M20 97h26" />
									</svg>
									<figcaption>Exhibit A · 12 noon</figcaption>
								</figure>
							{/if}
						</article>
					{/snippet}
				</SplitView>
			</section>
		</div>
	{/snippet}
</ComponentPageShell>

<style>
	.office {
		container-type: inline-size;
		overflow-wrap: anywhere;
	}
	p {
		margin: 1rem 0;
		font-weight: 600;
	}
	section {
		border: 1px solid var(--border);
		border-radius: 1rem;
		overflow: clip;
	}
	.layout {
		display: none;
		flex-wrap: wrap;
		gap: 0.5rem;
		justify-content: space-between;
		align-items: center;
		font-size: 0.9rem;
	}
	label {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 44px;
	}
	button {
		display: grid;
		gap: 0.25rem;
		width: 100%;
		padding: 1rem;
		text-align: start;
		cursor: pointer;
		border-bottom: 1px solid var(--border);
	}
	button[aria-pressed='true'] {
		background: color-mix(in srgb, currentColor 9%, transparent);
		box-shadow: inset 4px 0 currentColor;
	}
	button:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: -4px;
	}
	article {
		padding: 1rem;
		line-height: 1.5;
	}
	h2 {
		font: 400 1.75rem / 1.2 Georgia, serif;
		text-transform: none;
		margin-bottom: 0.75rem;
	}
	figure {
		max-width: 13rem;
		margin: 1rem 0 0;
		padding: 0.75rem;
		background: #fbf7ee; /* It's a photograph, so it stays pale in the dark theme. */
		color: #10151f;
		font-size: 0.8rem;
	}
	svg {
		display: block;
		width: 100%;
		margin-bottom: 0.5rem;
		fill: none;
		stroke-width: 1.4;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke: #10151f;
	}
	.gold {
		stroke: #a87b2d;
	}
	@media (scripting: enabled) {
		@container (min-width: calc(27rem + 2px)) {
			.layout {
				display: flex;
			}
		}
	}
</style>
