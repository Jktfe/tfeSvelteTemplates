<!--
  CommandK — press ⌘K (or Ctrl+K), type a few letters, and press Enter.
  It goes to a page, or does something.

  Put it on the page once, in your root layout. Phones have no ⌘ key, so give
  people a button as well, that sets open to true.

  No dependencies beyond Svelte 5.
  Start with <CommandK items={[{ label: 'Home', href: '/' }]} />.
-->
<script lang="ts" module>
	export interface CommandItem {
		label: string;
		/** Where it goes… */
		href?: string;
		/** …or what it does. */
		action?: () => void;
		/** A few more words, shown under the label. */
		description?: string;
		/** Other words that should find it. Nobody sees these. */
		keywords?: string;
		/** The heading to list it under. Keep items with the same heading together. */
		group?: string;
	}

	export interface CommandKProps {
		items: CommandItem[];
		/** Whether it's open. Use bind:open to open it from your own button. */
		open?: boolean;
		/** The key that opens it, along with ⌘ or Ctrl. */
		hotkey?: string;
		/** What the search box says until someone types. Screen readers use it too. */
		label?: string;
	}

	/** Without capitals or accents, so "cafe" finds "Café". */
	const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

	/** Finds the items that have every word, in any order, with the best first. */
	export function search(items: CommandItem[], typed: string) {
		const words = plain(typed).split(/\s+/).filter(Boolean);
		const hasAll = (text: string) => words.every((word) => plain(text).includes(word));

		const place = ({ label }: CommandItem) => {
			if (plain(label).startsWith(words.join(' '))) return 1; // Its name starts with the words.
			if (hasAll(label)) return 2; // They're somewhere in its name.
			return 3; // They're in its description or keywords.
		};

		return items
			.filter(({ label, description, keywords }) => hasAll(`${label} ${description ?? ''} ${keywords ?? ''}`))
			.sort((a, b) => place(a) - place(b));
	}
</script>

<script lang="ts">
	import { tick } from 'svelte';

	let { items, open = $bindable(false), hotkey = 'k', label = 'Search' }: CommandKProps = $props();

	const id = $props.id();
	let dialog: HTMLDialogElement;

	let typed = $state('');
	/** The highlighted item, counting from the top. */
	let chosen = $state(0);
	let currentPage = $state('');
	let pressedOutside = false;
	let enterBeganInside = false;
	let pointerWasAt = '';

	const searching = $derived(typed.trim() !== '');
	const found = $derived(searching ? search(items, typed) : items);

	/** Headings are only there until someone types. After that, the best match comes first, whatever its group. */
	const groups = $derived.by(() => {
		const groups: { name: string; first: number; items: CommandItem[] }[] = [];
		found.forEach((item, i) => {
			const name = searching ? '' : (item.group ?? '');
			if (groups.at(-1)?.name !== name) groups.push({ name, first: i, items: [] });
			groups.at(-1)!.items.push(item);
		});
		return groups;
	});

	$effect(() => {
		if (open === dialog.open) return;
		if (!open) return dialog.close();
		typed = '';
		chosen = 0;
		pointerWasAt = '';
		currentPage = location.pathname;
		dialog.showModal(); // Keeps Tab inside, closes on Escape, and puts focus back afterwards.
	});

	function onHotkey(event: KeyboardEvent) {
		if (event.defaultPrevented || !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== hotkey.toLowerCase()) return;
		event.preventDefault();
		if (event.repeat) return; // The key is being held down.
		// If there's another one open, leave this one closed.
		if (open || !document.querySelector('dialog.commandk[open]')) open = !open;
	}

	/** Choosing puts focus back on the button that opened this. A held Enter would press that too.
	    So a held Enter doesn't carry on into here, or out of here. */
	function ignoreHeldEnter(event: KeyboardEvent) {
		if (event.key !== 'Enter') return;
		const inside = event.composedPath().includes(dialog);
		if (!event.repeat) enterBeganInside = inside;
		else if (inside !== enterBeganInside) event.preventDefault();
	}

	async function highlight(i: number) {
		chosen = found.length ? (i + found.length) % found.length : 0; // Past the end, go round to the start.
		await tick();
		document.getElementById(`${id}-${chosen}`)?.scrollIntoView({ block: 'nearest' });
	}

	function onKey(event: KeyboardEvent) {
		// In Japanese or Chinese, Enter also finishes a word. Safari only says so with the number 229.
		if (event.isComposing || event.keyCode === 229) return;
		if (event.key === 'ArrowDown') highlight(chosen + 1);
		else if (event.key === 'ArrowUp') highlight(chosen - 1);
		else if (event.key === 'Enter') {
			// Someone may still be holding the Enter that opened this.
			if (!event.repeat) document.getElementById(`${id}-${chosen}`)?.click();
		} else return;
		event.preventDefault();
	}

	/** Browsers also say the pointer moved when the list scrolls under it, so check that it really did. */
	function onPointer(event: PointerEvent, i: number) {
		const at = `${event.clientX} ${event.clientY}`;
		if (pointerWasAt && at !== pointerWasAt) chosen = i;
		pointerWasAt = at;
	}

	function choose(item: CommandItem) {
		dialog.close(); // Close first, so the action can move focus wherever it likes.
		open = false;
		item.action?.();
	}
</script>

<svelte:window
	onkeydown={(event) => {
		onHotkey(event);
		ignoreHeldEnter(event);
	}}
/>

<!-- Escape sends "cancel" at once, and "close" a moment later. Using both means it can open again straight away.
     A click outside only counts if it started there too, so selecting text never closes it. -->
<dialog
	bind:this={dialog}
	class="commandk"
	aria-label={label}
	oncancel={() => (open = false)}
	onclose={() => (open = dialog.open)}
	onpointerdown={(event) => (pressedOutside = event.target === dialog)}
	onclick={(event) => {
		if (pressedOutside && event.target === dialog) open = false;
	}}
>
	{#if open}
		<div class="top">
			<!-- Focus stays in here. aria-activedescendant tells screen readers which item is highlighted. -->
			<input
				bind:value={typed}
				type="text"
				role="combobox"
				aria-label={label}
				aria-autocomplete="list"
				aria-expanded={found.length > 0}
				aria-controls="{id}-list"
				aria-activedescendant={found.length ? `${id}-${chosen}` : undefined}
				placeholder={label}
				autocomplete="off"
				spellcheck="false"
				oninput={() => highlight(0)}
				onkeydown={onKey}
			/>
			<button type="button" aria-label="Close" onclick={() => (open = false)}>✕</button>
		</div>

		<p class={{ nothing: !found.length }} role="status">
			{#if found.length}
				{found.length} {found.length === 1 ? 'result' : 'results'}
			{:else if !searching}
				There’s nothing here yet.
			{:else}
				Nothing found for “{typed.trim()}”. Try fewer letters.
			{/if}
		</p>

		<div id="{id}-list" class="list" role="listbox" aria-label="Results">
			{#each groups as { name, first, items }, g (g)}
				<div role="group" aria-label={name || undefined}>
					{#if name}<div class="group-name" aria-hidden="true">{name}</div>{/if}
					{#each items as item, j (j)}
						<!-- A real link, so ⌘-click opens a new tab. -->
						<svelte:element
							this={item.href ? 'a' : 'button'}
							id="{id}-{first + j}"
							class="item"
							role="option"
							tabindex="-1"
							type={item.href ? undefined : 'button'}
							href={item.href}
							aria-selected={first + j === chosen}
							onclick={() => choose(item)}
							onpointermove={(event: PointerEvent) => onPointer(event, first + j)}
						>
							<span class="label">{item.label}</span>
							{#if item.href === currentPage}<span class="here">You are here</span>{/if}
							{#if item.description}<span class="description">{item.description}</span>{/if}
						</svelte:element>
					{/each}
				</div>
			{/each}
		</div>
	{/if}
</dialog>

<style>
	.commandk {
		color-scheme: light dark;
		--text: light-dark(#0f172a, #f6f5f1);
		--quiet: light-dark(#5b6472, #a3a9b3);
		--line: light-dark(#e5e7eb, #2a2d31);
		--highlight: light-dark(#004695, #2861ae);

		box-sizing: border-box;
		width: min(40rem, 100% - 2rem);
		max-height: 70dvh;
		margin: 12dvh auto auto;
		padding: 0;
		overflow: hidden;
		border: 1px solid var(--line);
		border-radius: 0.75rem;
		background: light-dark(#ffffff, #18191c);
		color: var(--text);
		box-shadow: 0 1.5rem 3rem -0.75rem rgb(0 0 0 / 0.35);
	}

	/* If your site sets data-theme, follow that. */
	:global([data-theme='light']) .commandk {
		color-scheme: light;
	}
	:global([data-theme='dark']) .commandk {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .commandk {
		color-scheme: light;
	}

	/* The list scrolls, and everything above it stays put. */
	.commandk[open] {
		display: flex;
		flex-direction: column;
	}

	.commandk::backdrop {
		background: rgb(15 23 42 / 0.5);
	}

	/* The page behind stays still. */
	:global(html:has(.commandk[open])) {
		overflow: hidden;
	}

	.top {
		display: flex;
		flex: none;
		border-bottom: 1px solid var(--line);
	}

	input,
	button {
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
	}

	input {
		flex: 1;
		min-width: 0;
		padding: 1rem 0 1rem 1.25rem;
		font-size: 1.125rem;
		outline: none; /* The cursor shows that you're in it. */
	}

	input::placeholder {
		color: var(--quiet);
		opacity: 1;
	}

	.top button {
		width: 3.5rem;
		color: var(--quiet);
		cursor: pointer;
	}

	.top button:focus-visible {
		outline: 2px solid;
		outline-offset: -0.5rem;
	}

	p,
	.group-name {
		flex: none;
		margin: 0;
		padding: 0.5rem 1.25rem;
		color: var(--quiet);
		font-size: 0.8125rem;
	}

	.nothing {
		padding-block: 1.5rem;
		overflow-wrap: anywhere;
		font-size: 1rem;
		text-align: center;
	}

	.list {
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	.group-name {
		padding-top: 1rem;
		font-weight: 600;
	}

	.item {
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		column-gap: 0.75rem;
		width: 100%;
		min-height: 2.75rem;
		padding: 0.5rem 1.25rem;
		color: inherit;
		text-align: left;
		text-decoration: none;
		cursor: pointer;
	}

	.label,
	.description {
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.here,
	.description {
		color: var(--quiet);
		font-size: 0.8125rem;
	}

	.description {
		width: 100%;
	}

	/* On a phone, the keyboard covers half the screen, so keep the rows short. */
	@media (max-width: 30rem) {
		.description {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
	}

	.item[aria-selected='true'] {
		background: var(--highlight);
	}

	.item[aria-selected='true'],
	.item[aria-selected='true'] > span {
		color: #ffffff;
	}

	/* Slide in when it opens. */
	@media (prefers-reduced-motion: no-preference) {
		.commandk,
		.commandk::backdrop {
			transition:
				opacity 200ms ease-out,
				translate 200ms ease-out;
		}

		@starting-style {
			.commandk[open] {
				opacity: 0;
				translate: 0 -0.75rem;
			}

			.commandk[open]::backdrop {
				opacity: 0;
			}
		}
	}
</style>
