<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import TerminalWindow, { type TerminalLine } from '$lib/components/TerminalWindow.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/terminalwindow')!;

	const tea: TerminalLine[] = [
		{ type: 'command', text: 'make tea --strength builders' },
		{ type: 'output', text: '✓ Kettle on' },
		{ type: 'command', text: 'feed --who the-cat' },
		{ type: 'output', text: '✓ The cat was fed. The cat denies it.' },
		{ type: 'command', text: 'find biscuits --good-ones' },
		{ type: 'output', text: 'I’ve hidden them. You know why.' },
		{ type: 'command', text: 'water plants' },
		{ type: 'error', text: 'The cactus says no, thank you.' }
	];

	const cactus: TerminalLine[] = [
		{ type: 'command', text: 'ask cactus --nicely --with-a-hat-on --about "last Tuesday"' },
		{ type: 'error', text: 'The cactus would like a lawyer.' }
	];
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'CSS', 'Animation', 'A11y', 'Zero deps']}
	codeExplanation="The whole transcript is ordinary text, there from the start. CSS uncovers it a letter at a time, so nothing on the page moves, and a screen reader never hears single letters."
>
	{#snippet demo()}
		<div class="tw-demo">
			<section>
				<h3>Running the house</h3>
				<TerminalWindow title="kitchen" lines={tea} />
			</section>
			<section>
				<h3>A long command, in a small space</h3>
				<div class="tw-small"><TerminalWindow title="windowsill" lines={cactus} /></div>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>lines</code></td><td><code>{'{ type, text }[]'}</code></td><td>—</td><td>What’s typed, and what answers. The type is <code>command</code>, <code>output</code> or <code>error</code>.</td></tr>
				<tr><td><code>title</code></td><td><code>string</code></td><td><code>'Terminal'</code></td><td>The words at the top of the window.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.tw-demo {
		display: grid;
		gap: 3rem;
	}

	section {
		display: grid;
		grid-template-columns: minmax(0, 40rem);
		gap: 0.75rem;
	}

	.tw-small {
		max-width: 20rem;
	}
</style>
