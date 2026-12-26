<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import FolderFiles from '$lib/components/FolderFiles.svelte';
	import DatabaseStatus from '$lib/components/DatabaseStatus.svelte';

	const shell = catalogShellPropsForSlug('/folderfiles')!;

	let { data } = $props();

	let selectedIds = $state<number[]>([]);
	const selected = $derived(data.files.filter((file) => selectedIds.includes(file.id)));

	const codeExplanation =
		'An open folder is one list of files. A wide screen splits it in two by whether each file\'s id is in selectedIds, and a phone ticks them. Clicking, tapping, pressing Enter and dragging all change that one list, so they can never disagree. The cabinet needs no JavaScript to slide open: CSS moves everything after the folder you point at.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Drag & Drop', 'Native dialog', 'Database', 'A11y']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="ff-demo">
			<div class="ff-status">
				<DatabaseStatus
					usingDatabase={data.usingDatabase}
					source={data.dataSource}
					message={data.dataSourceMessage}
				/>
			</div>

			<section class="ff-section">
				<h4>Pick files from a cabinet</h4>
				<p class="ff-section__hint">
					Open a folder and pick some files. On a wide screen you can drag them across. On a phone,
					tap to tick them.
				</p>
				<div class="ff-stage">
					<FolderFiles folders={data.folders} files={data.files} bind:selectedIds />
				</div>
				<p class="ff-section__hint" aria-live="polite">
					Selected: {#if selected.length}{selected.map((file) => file.title).join(', ')}{:else}nothing yet{/if}
				</p>
			</section>

			<section class="ff-section">
				<h4>A small cabinet, with an empty folder</h4>
				<p class="ff-section__hint">Only the first folder has any files here. Any CSS colour works.</p>
				<div class="ff-stage">
					<FolderFiles
						folders={[
							{ id: 1, label: 'Recipes', color: '#fde68a', description: 'Things to cook this week' },
							{ id: 2, label: 'Travel', color: 'oklch(0.7 0.12 200)', description: 'Nothing planned yet' }
						]}
						files={[
							{ id: 1, folderId: 1, title: 'Lemon tart', previewText: 'Sharp, creamy and quick to make.' },
							{ id: 2, folderId: 1, title: 'Tomato soup', previewText: 'Best with a little basil on top.' }
						]}
					/>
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
					<td><code>folders</code></td>
					<td><code>Folder[]</code></td>
					<td><code>[]</code></td>
					<td>Each needs an <code>id</code>, <code>label</code> and <code>color</code>. The optional <code>description</code> shows inside the open folder.</td>
				</tr>
				<tr>
					<td><code>files</code></td>
					<td><code>FileItem[]</code></td>
					<td><code>[]</code></td>
					<td>Each needs an <code>id</code>, <code>title</code>, <code>previewText</code> and the <code>folderId</code> it belongs in. <code>subtitle</code> is optional.</td>
				</tr>
				<tr>
					<td><code>selectedIds</code></td>
					<td><code>number[]</code></td>
					<td><code>[]</code></td>
					<td>Ids of the chosen files, from every folder. Use <code>bind:selectedIds</code> to read or change them.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.ff-demo {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
	}

	.ff-status {
		display: flex;
		justify-content: flex-start;
	}

	.ff-stage {
		border: 1px solid var(--border);
		border-radius: var(--r-2, 12px);
		overflow: hidden;
		background: var(--surface);
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04);
	}

	.ff-section {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 10px;
		padding: 18px 0 0;
		border-top: 1px solid var(--border);
	}
	.ff-section:first-of-type {
		padding-top: 0;
		border-top: none;
	}
	.ff-section h4 {
		margin: 0;
		font-family: var(--font-mono);
		font-size: 12px;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--fg-3);
		font-weight: 500;
	}
	.ff-section__hint {
		margin: 0;
		font-size: 13px;
		line-height: 1.5;
		color: var(--fg-2);
	}
</style>
