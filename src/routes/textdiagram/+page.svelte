<script lang="ts">
	import { resolve } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import TextDiagram from '$lib/components/TextDiagram.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/textdiagram')!;

	const charts = {
		'Lost sock': `flowchart TD
  A[A sock is missing] --> B{Look in the machine}
  B -- found it --> C([Celebrate])
  B -- not there --> D{Look behind the machine}
  D -- found it --> C
  D -- not there --> E[Blame the Sock Goblin]
  E --> F([Wear odd socks])`,
		'Getting up': `flowchart TD
  A((Alarm)) --> B{Is it the weekend?}
  B -- yes --> C[Go back to sleep]
  B -- no --> D[Five more minutes]
  D --> E{Late yet?}
  E -- no --> D
  E -- yes --> F[Run]`,
		'Left to right': `flowchart LR
  A[Idea] --> B[Sketch]
  B --> C[Build]
  C --> D{Any good?}
  D -- not yet --> B
  D -- yes --> E([Ship it])`
	};
	let text = $state(charts['Lost sock']);
</script>

<svelte:head><title>TextDiagram — TFE / Svelte Templates</title></svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'SVG', 'Mermaid', 'Diagrams']}
	codeExplanation="Pele turns the words into an SVG. While you're half-way through a line, the last drawing that worked stays on the screen.">
	{#snippet demo()}
		<div class="samples" role="group" aria-label="Examples">
			{#each Object.entries(charts) as [name, chart] (name)}
				<button type="button" aria-pressed={text === chart} onclick={() => (text = chart)}>{name}</button>
			{/each}
		</div>
		<div class="editor">
			<label>Change the words
				<textarea bind:value={text} rows="9" wrap="off" spellcheck="false"></textarea>
			</label>
			<TextDiagram {text} label="Your flow chart" />
		</div>
		<p>
			<code>[square]</code> is a step, <code>{'{curly}'}</code> is a question, and <code>([both])</code> is an end.
			Want something to read, with cards to explore? See <a href={resolve('/explainercanvas', {})}>ExplainerCanvas</a>.
		</p>
	{/snippet}

	{#snippet api()}
		<table>
			<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
			<tbody>
				<tr><td><code>text</code></td><td>string</td><td>—</td><td>The flow chart, in Mermaid's words.</td></tr>
				<tr><td><code>label</code></td><td>string</td><td>Flow chart</td><td>What it shows, for screen readers.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.samples { display: flex; flex-wrap: wrap; gap: .5rem; margin-block-end: 1rem; }
	button { padding: .5rem .9rem; border: 1px solid var(--border); border-radius: 999px; background: var(--surface); color: var(--fg-1); font: inherit; font-size: .875rem; cursor: pointer; }
	button[aria-pressed='true'] { border-color: var(--accent); background: var(--accent); color: var(--accent-on); }
	button:focus-visible, textarea:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
	.editor { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(20rem, 100%), 1fr)); gap: 1rem; align-items: start; }
	label { display: grid; gap: .4rem; color: var(--fg-2); font-size: .875rem; }
	textarea { box-sizing: border-box; inline-size: 100%; padding: .8rem; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); color: var(--fg-1); font: 1rem/1.5 var(--font-mono, monospace); resize: vertical; }
	p { margin: 1rem 0 0; color: var(--fg-2); font-size: .9rem; }
</style>
