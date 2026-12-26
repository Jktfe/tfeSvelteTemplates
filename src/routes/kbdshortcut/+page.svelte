<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import KbdShortcut from '$lib/components/KbdShortcut.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/kbdshortcut')!;

	const life = [
		{ keys: 'Cmd Z', does: 'Un-say that' },
		{ keys: 'Cmd F', does: 'Find my actual keys' },
		{ keys: 'Cmd Shift N', does: 'Have a nap, privately' },
		{ keys: 'Ctrl Alt Delete', does: 'Start Monday again' },
		{ keys: 'G then B', does: 'Go to bed' },
		{ keys: 'Esc', does: 'Leave the party without saying goodbye' }
	];

	const computers = [
		{ name: 'Yours', mac: undefined },
		{ name: 'A Mac', mac: true },
		{ name: 'Not a Mac', mac: false }
	];
	let computer = $state(computers[0]);

	const anySays = [
		'You found me! Everybody thinks I’m a myth.',
		'Forty years of “press any key”, and they all press Enter.',
		'I try not to mind.',
		'You came back. Nobody comes back.',
		'I’d like to thank the space bar, who always believed in me.'
	];
	let presses = $state(0);

	/** It's the Any key, so any key will do. */
	function pressAny(event: KeyboardEvent) {
		if (event.repeat) {
			if (event.key === 'Enter') event.preventDefault();
		} else if (event.key.length === 1 && event.key !== ' ') presses++;
	}
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'A11y', 'Keyboard', 'Mac and Windows', 'Zero deps']}
	codeExplanation="Cmd is ⌘ on a Mac, and Ctrl everywhere else. The page can't be sure which it is until it reaches the browser, so the keys wait a moment before they appear. Screen readers get the words, such as “Command Shift P”, instead of the symbols."
>
	{#snippet demo()}
		<div class="kb-demo">
			<section>
				<h3>Shortcuts for life</h3>
				<dl class="kb-life">
					{#each life as { keys, does } (keys)}
						<div>
							<dt>{does}</dt>
							<dd><KbdShortcut {keys} mac={computer.mac} /></dd>
						</div>
					{/each}
				</dl>
				<div class="kb-computers" role="group" aria-label="Which computer?">
					{#each computers as choice (choice.name)}
						<button type="button" aria-pressed={computer.name === choice.name} onclick={() => (computer = choice)}>{choice.name}</button>
					{/each}
				</div>
			</section>

			<section>
				<h3>Press any key to continue</h3>
				<button type="button" class="kb-any" onkeydown={pressAny} onclick={() => presses++}><KbdShortcut keys="Any" /></button>
				<p role="status">{presses ? anySays[(presses - 1) % anySays.length] : ''}</p>
			</section>

			<section>
				<h3>It fits in with the words around it</h3>
				<p>Press <KbdShortcut keys="Cmd K" /> to search this site. That one really works.</p>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>What it does</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>keys</code></td>
					<td><code>string</code></td>
					<td>—</td>
					<td>
						The keys, with spaces between them: <code>"Cmd Shift P"</code>. Put <code>then</code> between keys that are pressed one after
						the other.
					</td>
				</tr>
				<tr>
					<td><code>mac</code></td>
					<td><code>boolean</code></td>
					<td>finds out</td>
					<td>Which computer it's for, if you know already.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.kb-demo {
		display: grid;
		gap: 2.5rem;
		color: var(--fg-1);
	}
	h3 {
		margin: 0 0 0.75rem;
		font-size: 1.125rem;
	}
	p {
		margin: 0;
	}

	.kb-life {
		margin: 0 0 1rem;
	}
	.kb-life div {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.25rem 1rem;
		padding: 0.75rem 0;
		border-top: 1px solid var(--border);
	}
	dt,
	dd {
		margin: 0;
	}

	button {
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		border: 1px solid var(--border);
		border-radius: 0.75rem;
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		cursor: pointer;
	}
	button[aria-pressed='true'] {
		border-color: var(--fg-1);
		background: var(--fg-1);
		color: var(--surface);
	}
	@media (forced-colors: active) {
		button[aria-pressed='true'] {
			border-width: 4px;
		}
	}
	button:focus-visible {
		outline: 2px solid var(--fg-1);
		outline-offset: 2px;
	}
	.kb-computers {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.kb-any {
		padding: 0.25rem;
		border: 0;
		background: none;
		font-size: 3rem;
	}
	.kb-any:active {
		translate: 0 3px;
	}
	.kb-any + p {
		min-height: 3em;
		padding-top: 0.75rem;
	}
</style>
