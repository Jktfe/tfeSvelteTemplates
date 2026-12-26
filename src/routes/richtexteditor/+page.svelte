<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import RichTextEditor from '$lib/components/RichTextEditor.svelte';

	const shell = catalogShellPropsForSlug('/richtexteditor')!;

	let draft = $state('<p>Dear upstairs neighbour,</p><p>It is <strong>two in the morning</strong>. Must you practise the <em>same</em> four notes?</p><p>Yours, wide awake,<br>Pat in 4B</p>');
	let notes = $state(
		'<h2>Things to leave out</h2><p>A few phrases that may not help.</p><ul><li>As my ceiling will confirm</li><li>In the interests of your trombone</li><li>See attached recording</li></ul>'
	);
	const lockedHtml =
		'<p>Dear upstairs neighbour,</p><p>Would you mind practising a little earlier? I’d love to hear how the tune ends.</p><p>Many thanks,<br>Pat in 4B</p>';

	const codeExplanation =
		'Paste a paragraph or select a few words to format them. The editor cleans pasted HTML before inserting it and gives you a cleaned copy after each edit. Check and clean content again on your server before displaying it.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'A11y', 'Theme-aware', 'Zero-dependency', 'Sanitised HTML']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="rte-demo">
			<section class="rte-demo-block">
				<h3>Draft one · Definitely do not send</h3>
				<p class="rte-demo-hint">
					Can you make Pat sound less cross? Select a few words and try the toolbar.
				</p>
				<RichTextEditor bind:value={draft} placeholder="Write something brilliant…" />
				<div class="rte-demo-state">
					<span class="rte-demo-label">Sanitised output</span>
					<pre class="rte-demo-code">{draft || '(empty)'}</pre>
				</div>
			</section>

			<section class="rte-demo-block">
				<h3>Notes to self</h3>
				<p class="rte-demo-hint">
					Choose a line in the list. The bullet button lights up.
				</p>
				<RichTextEditor bind:value={notes} ariaLabel="Notes to self" />
			</section>

			<section class="rte-demo-block">
				<h3>What Pat actually sent</h3>
				<p class="rte-demo-hint">
					This copy is read-only.
				</p>
				<RichTextEditor value={lockedHtml} ariaLabel="Sent letter" disabled />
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
					<td><code>value</code></td>
					<td><code>string</code> (bindable)</td>
					<td><code>''</code></td>
					<td>HTML for the draft. External replacements wait until focus leaves the editor and toolbar.</td>
				</tr>
				<tr>
					<td><code>placeholder</code></td>
					<td><code>string</code></td>
					<td><code>'Start writing…'</code></td>
					<td>Shown when the editor has no meaningful content.</td>
				</tr>
				<tr>
					<td><code>onChange</code></td>
					<td><code>(html: string) =&gt; void</code></td>
					<td><code>undefined</code></td>
					<td>Fires with the sanitised HTML after each edit that changes the content.</td>
				</tr>
				<tr>
					<td><code>ariaLabel</code></td>
					<td><code>string</code></td>
					<td><code>'Rich text editor'</code></td>
					<td>Accessible name for the editable region.</td>
				</tr>
				<tr>
					<td><code>disabled</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Disables editing and the toolbar; greys the surface.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.rte-demo {
		display: flex;
		flex-direction: column;
		gap: 2rem;
	}

	.rte-demo-block h3 {
		margin: 0 0 0.25rem;
		font-size: 1.05rem;
		font-weight: 700;
	}

	.rte-demo-hint {
		margin: 0 0 0.75rem;
		font-size: 0.9rem;
		opacity: 0.75;
		max-width: 60ch;
	}

	.rte-demo-state {
		margin-top: 0.75rem;
	}

	.rte-demo-label {
		display: block;
		font-size: 0.75rem;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		opacity: 0.6;
		margin-bottom: 0.3rem;
	}

	.rte-demo-code {
		margin: 0;
		padding: 0.6rem 0.75rem;
		border-radius: 0.5rem;
		background: light-dark(#f3f4f6, #1c1f26);
		border: 1px solid light-dark(#e2e5ea, #2c313a);
		font-size: 0.82rem;
		line-height: 1.5;
		white-space: pre-wrap;
		word-break: break-word;
		overflow-x: auto;
	}

	@media (max-width: 640px) {
		.rte-demo {
			gap: 1.5rem;
		}
	}
</style>
