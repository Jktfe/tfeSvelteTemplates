<script lang="ts">
	import { mirrorTheme } from '$lib/mirrorTheme';
	import { resolve } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/interactivecards')!;
	const sandbox = resolve('/interactivecards/sandbox', {});
	const props = [
		['projects', 'InteractiveCardsProject[]', 'Required', 'Each picture needs a title. Add an image URL; without one it shows a coloured tile. Artist and accent colour are optional.'],
		['scrollHeight', 'string', '300vh', 'Height of the scroll track. Use a value taller than the viewport.'],
		['onSelect', '(project) => void', 'Optional', 'Remember the last picture someone opened.']
	] as const;
</script>

<svelte:head>
	<title>InteractiveCards — TFE / Svelte Templates</title>
	<meta name="description" content="Scroll through a fan of pictures and pick one for a closer look." />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	codeExplanation="Scroll to unfold the fan. Each picture follows the scroll position directly. Pick a picture to open it in a native dialog. With reduced motion the fan stays still."
	tags={['Svelte 5', 'Scroll', 'Sticky', 'Dialog', 'Reduced-motion']}
>
	{#snippet demo()}
		<p class="ic-note">
			<strong>Seven pictures. Seven small disasters.</strong> Scroll inside the gallery, pick a picture to discover its title or <a href={sandbox}>open the full-page gallery</a>.
		</p>
		<div class="ic-frame">
			<div class="ic-bar" aria-hidden="true">
				<span class="ic-lights"><i></i><i></i><i></i></span>
				<code>{sandbox}</code>
			</div>
			<iframe
				src={sandbox}
				title="InteractiveCards live gallery — scroll through the pictures"
				loading="lazy"
				{@attach mirrorTheme}
			></iframe>
		</div>
		<p class="ic-note ic-copy">
			Copy <code>InteractiveCards.svelte</code> and give it your own pictures. The component is MIT;
			the photographs here are under the <a href="https://unsplash.com/license">Unsplash licence</a>, so swap them for yours.
		</p>
	{/snippet}

	{#snippet api()}
		<table>
			<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
			<tbody>
				{#each props as [name, type, fallback, description] (name)}
					<tr><td><code>{name}</code></td><td><code>{type}</code></td><td>{fallback}</td><td>{description}</td></tr>
				{/each}
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.ic-note {
		margin: 0 0 16px;
		color: var(--fg-2);
		font-size: 14px;
		line-height: 1.6;
	}
	.ic-note strong, .ic-note a { color: var(--fg-1); }
	.ic-note a {
		text-decoration: underline;
		text-underline-offset: 0.18em;
	}
	.ic-copy { margin: 12px 0 0; }
	.ic-frame {
		border-radius: var(--r-2);
		border: 1px solid var(--border);
		overflow: hidden;
		background: var(--surface);
	}
	.ic-bar {
		min-height: 36px;
		display: flex;
		align-items: center;
		gap: 12px;
		padding-inline: 12px;
		border-bottom: 1px solid var(--border);
		color: var(--fg-2);
		font-size: 11px;
	}
	.ic-lights { display: flex; gap: 5px; }
	.ic-lights i {
		inline-size: 7px;
		block-size: 7px;
		border-radius: 50%;
		background: #b65f4a;
	}
	.ic-lights i:nth-child(2) { background: #be8d47; }
	.ic-lights i:nth-child(3) { background: #729277; }
	iframe {
		display: block;
		width: 100%;
		height: clamp(540px, 72svh, 720px);
		border: 0;
	}
	iframe:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
</style>
