<!--
  FolderFiles — a filing cabinet. Open a folder, then pick files from it.

  On a wide screen, files glide between two trays, by click or drag.
  On a phone there is one list, and a tap ticks a file.

  No dependencies beyond Svelte 5.7.
  Start with:
    <FolderFiles {folders} {files} bind:selectedIds />
-->
<script lang="ts" module>
	// These shapes live here so that this one file is all you need to copy.
	export interface Folder {
		id: number;
		label: string;
		/** Any CSS colour. */
		color: string;
		/** Shown when you point at the folder, and inside it. */
		description?: string;
	}

	export interface FileItem {
		id: number;
		/** The `id` of the folder this file belongs in. */
		folderId: number;
		title: string;
		subtitle?: string;
		previewText: string;
	}

	export interface FolderFilesProps {
		/** The last one is at the front of the drawer. */
		folders?: Folder[];
		/** Every file, for all the folders. */
		files?: FileItem[];
		/** Ids of the chosen files. Use bind:selectedIds. */
		selectedIds?: number[];
	}
</script>

<script lang="ts">
	import { tick } from 'svelte';
	import { flip } from 'svelte/animate';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { MediaQuery } from 'svelte/reactivity';

	let { folders = [], files = [], selectedIds = $bindable([]) }: FolderFilesProps = $props();

	// Two trays would sit one above the other here, and a picked file would leap out of sight.
	const narrow = new MediaQuery('max-width: 40rem');
	// A finger on a file should scroll the list, not pick the file up.
	const touch = new MediaQuery('pointer: coarse');

	let dialogEl: HTMLDialogElement;
	let openId = $state<number>();
	let draggedId = $state<number>();
	let dragOver = $state('');
	let announcement = $state('');

	const openFolder = $derived(folders.find((folder) => folder.id === openId));
	const folderFiles = $derived(files.filter((file) => file.folderId === openId));

	// On a wide screen, the two trays are the same list, split in two.
	const trays = $derived(
		narrow.current
			? [{ name: 'Files', empty: 'This folder is empty.', files: folderFiles }]
			: [
					{
						name: 'Selected',
						empty: 'Pick a file to add it here.',
						files: folderFiles.filter((file) => selectedIds.includes(file.id))
					},
					{
						name: 'All items',
						empty: folderFiles.length ? 'You have selected everything.' : 'This folder is empty.',
						files: folderFiles.filter((file) => !selectedIds.includes(file.id))
					}
				]
	);
	const chosen = $derived(folderFiles.filter((file) => selectedIds.includes(file.id)).length);

	const duration = $derived(prefersReducedMotion.current ? 0 : 280);

	// Where the moving file was, so that it can glide from there to its new place.
	let startedAt: DOMRect | undefined;

	function glide(card: HTMLElement) {
		if (!startedAt) return { duration: 0 };
		const endsAt = card.getBoundingClientRect();
		const x = startedAt.left - endsAt.left;
		const y = startedAt.top - endsAt.top;
		return {
			duration,
			easing: cubicOut,
			css: (_: number, left: number) =>
				`position: relative; z-index: 1; transform: translate(${x * left}px, ${y * left}px)`
		};
	}

	async function open(folder: Folder, button: HTMLElement) {
		button.focus(); // Safari doesn't do this on a click, and closing returns you here.
		openId = folder.id;
		announcement = '';
		await tick();
		dialogEl.showModal();
	}

	const cardFor = (file: FileItem) =>
		dialogEl.querySelector(`[data-file="${file.id}"]`)!.closest('li')!;

	async function move(file: FileItem) {
		const selecting = !selectedIds.includes(file.id);
		const nextIds = selecting
			? [...selectedIds, file.id]
			: selectedIds.filter((id) => id !== file.id);
		// In one list nothing moves, and the button itself says whether it's picked.
		if (narrow.current) {
			selectedIds = nextIds;
			return;
		}
		const card = cardFor(file);
		const neighbour = card.nextElementSibling ?? card.previousElementSibling;
		startedAt = card.getBoundingClientRect();

		selectedIds = nextIds;
		announcement = `${file.title} moved to ${selecting ? 'Selected' : 'All items'}.`;
		await tick();
		startedAt = undefined;

		// The button you pressed has moved away, so carry on from the next file.
		const next = (neighbour as HTMLElement) ?? cardFor(file);
		next.querySelector('button')!.focus({ preventScroll: true });

		// It is still gliding, so scroll to where it will stop. "offsetTop" ignores
		// the glide, which scrollIntoView() would not.
		const highest = next.offsetTop - dialogEl.querySelector('header')!.offsetHeight - 16;
		const lowest = next.offsetTop + next.offsetHeight + 16 - dialogEl.clientHeight;
		dialogEl.scrollTop = Math.min(highest, Math.max(lowest, dialogEl.scrollTop));
	}

	function drop(event: DragEvent, trayName: string) {
		event.preventDefault();
		const file = folderFiles.find((item) => item.id === draggedId);
		const from = trays.find((tray) => file && tray.files.includes(file));
		if (file && from?.name !== trayName) move(file);
		endDrag();
	}

	/** How many files live in a folder (shown on its tab). */
	function countIn(folder: { id: number }) {
		return files.filter((file) => file.folderId === folder.id).length;
	}

	function endDrag() {
		draggedId = undefined;
		dragOver = '';
	}

	// The open folder may be taken out of the list.
	$effect(() => {
		if (!openFolder) dialogEl.close();
	});
</script>

<section class="ff-cabinet" aria-label="Filing cabinet">
	{#each folders as folder (folder.id)}
		<button
			type="button"
			class="ff-folder"
			style:--folder-color={folder.color}
			aria-haspopup="dialog"
			onclick={(event) => open(folder, event.currentTarget)}
		>
			<span class="ff-tab">
				<span class="ff-label">{folder.label}</span>
				<span class="ff-count">{countIn(folder)} <span>{countIn(folder) === 1 ? 'file' : 'files'}</span></span>
			</span>
			<span class="ff-front">
				{#if folder.description}<span class="ff-about">{folder.description}</span>{/if}
			</span>
		</button>
	{/each}
	<div class="ff-drawer"></div>
</section>

<!-- Clicking the dialog itself, not something inside it, means the backdrop. -->
<dialog
	bind:this={dialogEl}
	class="ff-open"
	style:--folder-color={openFolder?.color}
	aria-label="{openFolder?.label} folder"
	onclick={(event) => event.target === dialogEl && dialogEl.close()}
	onclose={endDrag}
>
	{#key openId}
		<header>
			<h3>{openFolder?.label}</h3>
			<button type="button" class="ff-close" aria-label="Close folder" onclick={() => dialogEl.close()}>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
			</button>
		</header>

		{#if openFolder?.description}<p class="ff-summary">{openFolder.description}</p>{/if}

		<div class="ff-trays">
			{#each trays as tray (tray.name)}
				<section
					class={['ff-tray', { single: narrow.current, over: draggedId !== undefined && dragOver === tray.name }]}
					aria-label={tray.name}
					ondragover={(event) => {
						if (draggedId === undefined) return;
						event.preventDefault(); // Tells the browser that dropping here is allowed.
						dragOver = tray.name;
					}}
					ondrop={(event) => drop(event, tray.name)}
				>
					<h4>
						{tray.name}
						<span>{narrow.current ? `${chosen} of ${tray.files.length} selected` : tray.files.length}</span>
					</h4>
					{#if !tray.files.length}<p>{tray.empty}</p>{/if}
					<ul role="list">
						{#each tray.files as file (file.id)}
							<li
								draggable={!narrow.current && !touch.current}
								class={{ dragging: draggedId === file.id }}
								ondragstart={(event) => {
									draggedId = file.id;
									event.dataTransfer?.setData('text/plain', file.title);
								}}
								ondragend={endDrag}
								in:glide
								animate:flip={{ duration }}
							>
								<button
									type="button"
									data-file={file.id}
									aria-label={file.title}
									aria-pressed={selectedIds.includes(file.id)}
									onclick={() => move(file)}
								>
									<strong>{file.title}</strong>
									{#if file.subtitle}<small>{file.subtitle}</small>{/if}
									<span>{file.previewText}</span>
								</button>
							</li>
						{/each}
					</ul>
				</section>
			{/each}
		</div>
	{/key}
	<p class="ff-announcement" role="status">{announcement}</p>
</dialog>

<style>
	.ff-cabinet,
	.ff-open {
		color-scheme: light dark;
		--ff-cabinet: light-dark(#e6e8ec, #15181c);
		--ff-drawer: light-dark(#cfd4db, #2a2f37);
		--ff-handle: light-dark(#8b95a3, #7b8594);
		--ff-paper: light-dark(#ffffff, #f4f1e8);
		--ff-ink: #1a202c;
		--ff-surface: light-dark(#ffffff, #1e2126);
		--ff-tray: light-dark(#f1f3f6, #15181c);
		--ff-border: light-dark(#d5dae1, #3a424e);
		--ff-text: light-dark(#1a202c, #f1f5f9);
		--ff-muted: light-dark(#5a6475, #a3aebd);
		--ff-focus: light-dark(#146ef5, #8ab8ff);
	}

	:global([data-theme='light']) .ff-cabinet,
	:global([data-theme='light']) .ff-open {
		color-scheme: light;
	}
	:global([data-theme='dark']) .ff-cabinet,
	:global([data-theme='dark']) .ff-open {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .ff-cabinet,
	:global([data-theme='dark'] [data-theme='light']) .ff-open {
		color-scheme: light;
	}

	button {
		font: inherit;
		cursor: pointer;
	}

	/* ---------- The cabinet ---------- */

	.ff-cabinet {
		--slide: 2.75rem;
		box-sizing: border-box;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		padding: 2rem max(1rem, 50% - 22rem) calc(var(--slide) + 1rem);
		overflow: hidden;
		background: var(--ff-cabinet);
	}

	/* Each folder is pulled up over the one behind it, leaving its tab showing.
	   The empty space beside the tab lets clicks through to the folder behind. */
	.ff-folder {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: start;
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
		background: none;
		text-align: start;
		pointer-events: none;
	}

	.ff-folder + .ff-folder {
		margin-top: calc(-1 * var(--slide));
	}

	.ff-folder,
	.ff-drawer {
		transition: translate 0.35s cubic-bezier(0.22, 1, 0.36, 1);
	}

	/* "~" means "everything after": the folders in front, and the drawer.
	   Only with a mouse: after a tap the drawer would be left hanging open. */
	@media (hover: hover) {
		.ff-folder:is(:hover, :focus-visible) ~ * {
			translate: 0 var(--slide);
		}

		.ff-folder:is(:hover, :focus-visible) .ff-about {
			opacity: 1;
			transition-delay: 0.1s;
		}
	}

	.ff-tab,
	.ff-front {
		pointer-events: auto;
		background: var(--folder-color);
	}

	.ff-tab {
		box-sizing: border-box;
		max-width: 100%;
		padding: 0.5rem 0.6rem 0.35rem;
		border-radius: 10px 10px 0 0;
		box-shadow: 0 -3px 8px rgba(0, 0, 0, 0.12);
	}

	/* A paper label stays readable whatever colour the folder is. */
	.ff-tab,
	.ff-front {
		display: flex;
		gap: 0.4rem;
	}

	.ff-label,
	.ff-count,
	.ff-about {
		padding: 0.25rem 0.75rem;
		overflow: hidden;
		border-radius: 4px;
		background: var(--ff-paper);
		color: var(--ff-ink);
		line-height: 1.5rem;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.ff-label {
		font-weight: 600;
	}

	.ff-count {
		flex: none;
	}

	.ff-front {
		box-sizing: border-box;
		align-items: start;
		width: 100%;
		height: calc(var(--slide) + 1rem);
		padding: 0.4rem 0.6rem;
		border-radius: 0 10px 0 0;
		box-shadow:
			0 -2px 10px rgba(0, 0, 0, 0.14),
			inset 0 1px 0 rgba(255, 255, 255, 0.3);
	}

	/* The description waits until there is room to read it. */
	.ff-about {
		font-size: 0.875rem;
		opacity: 0;
		transition: opacity 0.2s;
	}

	/* With room to spare, stagger the tabs so that they all show. */
	@media (min-width: 40rem) {
		.ff-folder:nth-child(3n + 2) .ff-tab {
			margin-inline-start: 26%;
		}
		.ff-folder:nth-child(3n) .ff-tab {
			margin-inline-start: 52%;
		}
	}

	/* On a phone the number is enough; screen readers still hear "files". */
	@media (max-width: 40rem) {
		.ff-label,
		.ff-count {
			padding-inline: 0.45rem;
			font-size: 0.925rem;
		}

		.ff-count span {
			font-size: 0;
		}
	}

	.ff-drawer {
		position: relative;
		height: 4.5rem;
		margin: calc(-1 * var(--slide)) -0.5rem 0;
		border-radius: 8px;
		background: var(--ff-drawer);
		box-shadow:
			0 -4px 14px rgba(0, 0, 0, 0.2),
			inset 0 1px 0 rgba(255, 255, 255, 0.25);
	}

	.ff-drawer::after {
		content: '';
		position: absolute;
		inset: 1.75rem calc(50% - 3rem) auto;
		height: 0.75rem;
		border-radius: 99px;
		background: var(--ff-handle);
		box-shadow: 0 2px 3px rgba(0, 0, 0, 0.3);
	}

	/* ---------- An open folder ---------- */

	/* Keep the page behind still while a folder is open. */
	:global(html:has(.ff-open[open])) {
		overflow: hidden;
	}

	.ff-open {
		box-sizing: border-box;
		width: min(64rem, 100% - 2rem);
		max-width: none;
		height: min(46rem, 100% - 2rem);
		max-height: none;
		padding: 0;
		border: 0;
		border-top: 0.75rem solid var(--folder-color);
		border-radius: 14px;
		background: var(--ff-surface);
		color: var(--ff-text);
		box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
		overscroll-behavior: contain;
		/* Files scroll to just below the header, not underneath it. */
		scroll-padding: calc(max(44px, 22vh) + 1.5rem) 0 1rem;
	}

	/* "flex" only while open, or the closed dialog would show on the page. */
	.ff-open[open] {
		display: flex;
		flex-direction: column;
	}

	.ff-open::backdrop {
		background: rgba(0, 0, 0, 0.6);
	}

	header {
		position: sticky;
		z-index: 1;
		top: 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.5rem 1rem 0.5rem 1.5rem;
		background: var(--ff-surface);
	}

	/* A very long name scrolls, so it can't push the files out of view. */
	h3 {
		min-width: 0;
		max-height: 22vh;
		overflow-y: auto;
		margin: 0;
		font-size: 1.35rem;
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.ff-close {
		flex: none;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 1px solid var(--ff-border);
		border-radius: 50%;
		background: none;
		color: inherit;
	}

	.ff-close svg {
		width: 20px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}

	.ff-trays {
		flex: 1 0 auto;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
		gap: 1rem;
		padding: 0 1rem 1rem;
	}

	.ff-tray {
		min-width: 0;
		padding: 1rem;
		border: 2px dashed transparent;
		border-radius: 10px;
		background: var(--ff-tray);
	}

	.ff-tray.over {
		border-color: var(--ff-focus);
	}

	h4 {
		margin: 0 0 0.75rem;
		font-size: 1rem;
		font-weight: 600;
	}

	h4 span,
	.ff-tray p,
	li small,
	li span {
		color: var(--ff-muted);
	}

	.ff-tray p {
		margin: 0;
	}

	ul {
		display: grid;
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		min-width: 0;
	}

	li.dragging {
		opacity: 0.5;
	}

	li button {
		box-sizing: border-box;
		display: grid;
		gap: 0.25rem;
		width: 100%;
		padding: 0.9rem 1rem;
		border: 1px solid var(--ff-border);
		border-inline-start: 5px solid var(--folder-color);
		border-radius: 8px;
		background: var(--ff-surface);
		color: inherit;
		text-align: start;
		overflow-wrap: anywhere;
		transition: box-shadow 0.2s;
	}

	@media (hover: hover) {
		li button:hover {
			box-shadow: 0 4px 12px light-dark(rgba(0, 0, 0, 0.12), rgba(0, 0, 0, 0.5));
		}
	}

	/* One list: a round box beside the title, ticked when the file is picked.
	   It's measured in pixels, so large text keeps its room to wrap. */
	.single li button {
		position: relative;
	}
	.single li strong {
		padding-inline-end: 32px;
	}
	.single li button::after {
		content: '';
		position: absolute;
		top: 12px;
		inset-inline-end: 12px;
		box-sizing: border-box;
		width: 24px;
		height: 24px;
		border: 2px solid var(--ff-muted);
		border-radius: 50%;
		font-size: 14px;
		font-weight: 700;
		line-height: 20px;
		text-align: center;
	}
	.single li button[aria-pressed='true'] {
		border-color: var(--ff-focus);
		background: color-mix(in srgb, var(--ff-focus) 14%, var(--ff-surface));
	}
	.single li button[aria-pressed='true']::after {
		content: '✓';
		border-color: currentColor;
	}

	.ff-summary {
		margin: 0;
		padding: 0 1rem 0.75rem 1.5rem; /* The same start as the name above it. */
		color: var(--ff-muted);
		overflow-wrap: anywhere;
	}

	li small {
		font-size: 0.85rem;
	}

	li span {
		display: -webkit-box;
		overflow: hidden;
		font-size: 0.925rem;
		line-height: 1.5;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
	}

	/* Read out by screen readers, but not shown. */
	.ff-announcement {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: 0;
		overflow: hidden;
		clip-path: inset(50%);
	}

	/* In a narrow space, large text mustn't be squeezed out by padding. */
	@media (max-width: 40rem) {
		.ff-trays {
			padding-inline: min(1rem, 3vw);
		}
		.ff-tray,
		li button {
			padding-inline: min(1rem, 3vw);
		}
	}

	/* ---------- Focus and motion ---------- */

	.ff-close:focus-visible,
	li button:focus-visible {
		outline: 3px solid var(--ff-focus);
		outline-offset: 2px;
	}

	.ff-folder:focus-visible {
		outline: none;
	}

	.ff-folder:focus-visible .ff-label {
		outline: 3px solid var(--ff-focus);
		outline-offset: 2px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.ff-open[open] {
			animation: ff-rise 0.3s cubic-bezier(0.22, 1, 0.36, 1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.ff-folder,
		.ff-drawer,
		.ff-about,
		li button {
			transition: none;
		}
	}

	@keyframes ff-rise {
		from {
			opacity: 0;
			translate: 0 3rem;
		}
	}
</style>
