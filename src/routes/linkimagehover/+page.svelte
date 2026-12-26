<!--
	LinkImageHover Demo Page (TFE shell)
-->

<script lang="ts">
	import LinkImageHover from '$lib/components/LinkImageHover.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import type { PageData } from './$types';

	const shell = catalogShellPropsForSlug('/linkimagehover')!;

	let { data }: { data: PageData } = $props();
	let cityLinks = $derived(data.cityLinks);
	let natureLinks = $derived(data.natureLinks);

	const codeExplanation =
		"It's an ordinary link with a picture tucked inside. Hovering over the link, or tabbing to it, opens the picture. CSS puts it above the link, or below when there isn't room. The picture isn't downloaded until someone asks to see it. On a touch screen, one tap follows the link.";
</script>

<svelte:head>
	<title>LinkImageHover — TFE / Svelte Templates</title>
	<meta
		name="description"
		content="Links that show a picture of where they lead, for mouse and keyboard. No libraries."
	/>
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Hover', 'Accessible', 'Database-backed']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="lh-demo">
			<section class="lh-section">
				<h3>In a sentence</h3>
				<p class="lh-hint">Hover over a link, or press Tab to reach it. Escape puts the picture away.</p>
				<div class="lh-stage">
					<p class="lh-story">
						We left before sunrise, climbed towards the
						<LinkImageHover
							href="https://en.wikipedia.org/wiki/Mountain"
							text="snowy peaks"
							imageSrc="/img/cardstack/mountain-vista.webp"
						/>, and came down through a
						<LinkImageHover
							href="https://en.wikipedia.org/wiki/Forest"
							text="quiet green forest"
							imageSrc="/img/cardstack/forest-path.webp"
						/>. That night we saw the
						<LinkImageHover
							href="https://en.wikipedia.org/wiki/Aurora"
							text="northern lights"
							imageSrc="/img/cardstack/northern-lights.webp"
						/>.
					</p>
				</div>
			</section>

			<section class="lh-section">
				<h3>Cities, from the database</h3>
				<div class="lh-stage">
					<div class="lh-grid">
						{#each cityLinks as link (link.href)}
							<LinkImageHover
								href={link.href}
								text={link.text}
								imageSrc={link.imageSrc}
								imageAlt={link.imageAlt}
							/>
						{/each}
					</div>
				</div>
			</section>

			<section class="lh-section">
				<h3>Nature, from the database</h3>
				<div class="lh-stage">
					<div class="lh-grid">
						{#each natureLinks as link (link.href)}
							<LinkImageHover
								href={link.href}
								text={link.text}
								imageSrc={link.imageSrc}
								imageAlt={link.imageAlt}
							/>
						{/each}
					</div>
				</div>
			</section>

			<section class="lh-section">
				<h3>Three sizes</h3>
				<div class="lh-stage lh-stage--row">
					<div class="lh-size">
						<LinkImageHover
							href="https://en.wikipedia.org/wiki/Mountain"
							text="Small"
							imageSrc="/img/cardstack/mountain-vista.webp"
							imageSize="128px"
						/>
						<span class="lh-size__label">128px</span>
					</div>
					<div class="lh-size">
						<LinkImageHover
							href="https://en.wikipedia.org/wiki/Mountain"
							text="Medium"
							imageSrc="/img/cardstack/mountain-vista.webp"
							imageSize="176px"
						/>
						<span class="lh-size__label">176px</span>
					</div>
					<div class="lh-size">
						<LinkImageHover
							href="https://en.wikipedia.org/wiki/Mountain"
							text="Large"
							imageSrc="/img/cardstack/mountain-vista.webp"
							imageSize="256px"
						/>
						<span class="lh-size__label">256px</span>
					</div>
				</div>
			</section>
		</div>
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
					<td><code>href</code></td>
					<td><code>string</code></td>
					<td>Required</td>
					<td>Where the link goes.</td>
				</tr>
				<tr>
					<td><code>text</code></td>
					<td><code>string</code></td>
					<td>Required</td>
					<td>The words of the link.</td>
				</tr>
				<tr>
					<td><code>imageSrc</code></td>
					<td><code>string</code></td>
					<td>Required</td>
					<td>The picture to show.</td>
				</tr>
				<tr>
					<td><code>imageAlt</code></td>
					<td><code>string</code></td>
					<td><code>''</code></td>
					<td>What the picture shows, if it adds something the link's words don't say.</td>
				</tr>
				<tr>
					<td><code>imageSize</code></td>
					<td><code>string</code></td>
					<td><code>'176px'</code></td>
					<td>Width and height of the picture, as any CSS length.</td>
				</tr>
				<tr>
					<td><code>target</code></td>
					<td><code>string</code></td>
					<td>None</td>
					<td>Use <code>"_blank"</code> to open the link in a new tab.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.lh-demo {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 24px;
	}
	.lh-section {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 10px;
	}
	.lh-section h3 {
		margin: 0;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
		color: var(--fg-1);
	}
	.lh-hint {
		margin: 0;
		color: var(--fg-2);
	}
	.lh-story {
		max-width: 34rem;
		margin: 0;
		font-size: 1.25rem;
		line-height: 1.8;
	}
	.lh-stage {
		padding: 64px 32px;
		border-radius: 12px;
		background: var(--surface);
		border: 1px solid var(--border);
		min-height: 220px;
		display: flex;
		justify-content: center;
		align-items: center;
	}
	.lh-stage--row {
		flex-wrap: wrap;
		gap: 32px;
	}
	.lh-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
		gap: 32px;
		width: 100%;
		max-width: 600px;
	}
	.lh-size {
		display: grid;
		gap: 12px;
		justify-items: center;
	}
	.lh-size__label {
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--fg-3);
	}
</style>
