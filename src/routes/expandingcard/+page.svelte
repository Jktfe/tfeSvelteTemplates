<script lang="ts">
	import ExpandingCard from '$lib/components/ExpandingCard.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import DatabaseStatus from '$lib/components/DatabaseStatus.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const shell = catalogShellPropsForSlug('/expandingcard')!;

	let open = $state(true);

	const codeExplanation =
		"The card is the browser's own <details> element, which already opens, closes, works from the keyboard and tells screen readers what it's doing. The rest is CSS. A container query checks how much space the card has: with plenty, the second page unfolds to the side, and otherwise it unfolds downwards.";
</script>

<svelte:head>
	<title>ExpandingCard — TFE / Svelte Templates</title>
	<meta
		name="description"
		content="A card that unfolds to tell you more, to the side or downwards. Built on the details element."
	/>
</svelte:head>

<ComponentPageShell
	{...shell.props}
	{codeExplanation}
	tags={['Svelte 5', 'CSS only', 'Accessible', 'Theme-aware']}
>
	{#snippet demo()}
		<div class="ec-status">
			<DatabaseStatus
				usingDatabase={data.usingDatabase}
				source={data.dataSource}
				message={data.dataSourceMessage}
			/>
		</div>

		<section class="ec-section">
			<header class="ec-section__header">
				<h3>Unfold it</h3>
				<p>Click the card, or press Enter or Space. This one starts open, with <code>bind:open</code>.</p>
			</header>
			<div class="ec-stage">
				<ExpandingCard
					bind:open
					bgColor="#fbf7ee"
					imageSrc="/img/cardstack/city-lights.webp"
					heading="City lights"
					compactText="The best hour to see it"
					expandedText="Come just after sunset, when the sky is still blue and the windows have started to glow. You have about twenty minutes before it's properly dark. Bring a coat: it's always windier up here than you expect."
				/>
			</div>
			<p class="ec-state">The card is <code>{open ? 'open' : 'closed'}</code></p>
		</section>

		{#if data.expandingCards?.length}
			<section class="ec-section">
				<header class="ec-section__header">
					<h3>From the database</h3>
					<p>These come from the database, or from sample data if there isn't one.</p>
				</header>
				<div class="ec-stack">
					{#each data.expandingCards as card (card.heading)}
						<div class="ec-stage ec-stage--inner">
							<ExpandingCard
								imageSrc={card.imageSrc}
								imageAlt={card.imageAlt}
								heading={card.heading}
								compactText={card.compactText}
								expandedText={card.expandedText}
								bgColor={card.bgColor}
							/>
						</div>
					{/each}
				</div>
			</section>
		{/if}

		<section class="ec-section">
			<header class="ec-section__header">
				<h3>Colours</h3>
				<p>Set <code>bgColor</code> to any CSS colour. These cards have less space, so they open downwards.</p>
			</header>
			<div class="ec-grid">
				<div class="ec-stage ec-stage--inner">
					<ExpandingCard
						imageSrc="/img/cardstack/forest-path.webp"
						heading="The short cut"
						compactText="Ten minutes, he said"
						expandedText="Forty minutes later, still lovely, still lost."
						bgColor="#eef0e6"
					/>
				</div>
				<div class="ec-stage ec-stage--inner">
					<ExpandingCard
						imageSrc="/img/cardstack/desert-dunes.webp"
						heading="No shade"
						compactText="Bring the hat"
						expandedText="The hat is on the kitchen table, two hundred miles away."
						bgColor="#f4ead2"
					/>
				</div>
				<div class="ec-stage ec-stage--inner">
					<ExpandingCard
						imageSrc="/img/cardstack/ocean-waves.webp"
						heading="The sea, again"
						compactText="It has not stopped"
						expandedText="Still coming in. We checked twice."
						bgColor="#e8ecf0"
					/>
				</div>
				<div class="ec-stage ec-stage--inner">
					<ExpandingCard
						imageSrc="/img/cardstack/northern-lights.webp"
						heading="The late show"
						compactText="Worth staying up for"
						expandedText="It started the moment everyone had gone to bed."
						bgColor="#e9e6f0"
					/>
				</div>
			</div>
		</section>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr>
					<th>Prop</th>
					<th>Type</th>
					<th>Default</th>
					<th>Description</th>
				</tr>
			</thead>
			<tbody>
				<tr>
					<td><code>imageSrc</code></td>
					<td><code>string</code></td>
					<td>Required</td>
					<td>The picture on the front.</td>
				</tr>
				<tr>
					<td><code>heading</code></td>
					<td><code>string</code></td>
					<td>Required</td>
					<td>The card's title.</td>
				</tr>
				<tr>
					<td><code>compactText</code></td>
					<td><code>string</code></td>
					<td>Required</td>
					<td>A few words for the front of the card.</td>
				</tr>
				<tr>
					<td><code>expandedText</code></td>
					<td><code>string</code></td>
					<td>Required</td>
					<td>The rest of the story, on the page that unfolds.</td>
				</tr>
				<tr>
					<td><code>imageAlt</code></td>
					<td><code>string</code></td>
					<td><code>''</code></td>
					<td>What the picture shows. Leave it out if the picture is only decoration.</td>
				</tr>
				<tr>
					<td><code>bgColor</code></td>
					<td><code>string</code></td>
					<td><code>'#ecfccb'</code></td>
					<td>Any CSS colour.</td>
				</tr>
				<tr>
					<td><code>open</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Whether the card is open. Use <code>bind:open</code> to follow or change it.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.ec-status {
		margin-bottom: 16px;
	}
	.ec-section {
		display: grid;
		gap: 12px;
	}
	.ec-section + .ec-section {
		margin-top: 28px;
	}
	.ec-section__header h3 {
		margin: 0 0 4px;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
		color: var(--fg-1);
	}
	.ec-section__header p {
		margin: 0;
		font-size: 13px;
		line-height: 1.5;
		color: var(--fg-2);
	}
	.ec-section__header code {
		font-family: var(--font-mono);
		font-size: 12px;
		background: var(--surface-2);
		padding: 1px 6px;
		border-radius: var(--r-1);
	}
	.ec-stage {
		display: grid;
		place-items: center;
		min-height: clamp(320px, 46vw, 430px);
		padding: clamp(14px, 4vw, 24px);
		border-radius: var(--r-2);
		background: var(--surface-2);
		border: 1px solid var(--border);
	}
	.ec-stage--inner {
		min-height: clamp(300px, 42vw, 380px);
		padding: clamp(12px, 3vw, 18px);
	}
	.ec-stack {
		display: grid;
		gap: 12px;
	}
	.ec-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
		gap: 12px;
	}
	.ec-state {
		margin: 0;
		color: var(--fg-2);
	}
</style>
