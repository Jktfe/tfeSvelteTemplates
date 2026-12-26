<script lang="ts">
	import { mirrorTheme } from '$lib/mirrorTheme';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	const shell = catalogShellPropsForSlug('/floatingdock')!;
	const codeExplanation =
		'Each desk has its own address. The dock underlines the one you’re visiting. Hover over an icon to grow it and its neighbours, or use Tab to grow one at a time. The links stay put.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Hover', 'CSS transforms', 'Responsive']}
	{codeExplanation}
>
	{#snippet demo()}
		<p>Six desks, and none of it is yours. Try the last one after dark.</p>
		<iframe {@attach mirrorTheme} src="/floatingdock/sandbox" title="Lost Property Office"></iframe>
		<a href="/floatingdock/sandbox">Open the office full size</a>
	{/snippet}
</ComponentPageShell>

<style>
	iframe {
		display: block;
		width: 100%;
		height: 32rem;
		border: 1px solid var(--border);
		border-radius: 1rem;
		margin: 1rem 0;
	}
	a {
		color: inherit;
		text-decoration: underline;
	}
</style>
