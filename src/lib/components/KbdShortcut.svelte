<!--
  KbdShortcut — draws a keyboard shortcut, with the right keys for whoever's looking.

    <KbdShortcut keys="Cmd K" />        ⌘ K on a Mac, Ctrl + K everywhere else
    <KbdShortcut keys="Cmd Shift P" />
    <KbdShortcut keys="G then S" />     one after the other

  It only draws them. Your own code still has to listen for the keys.
  No dependencies beyond Svelte 5. KbdShortcut.md has the rest.
-->
<script lang="ts" module>
	// What's drawn on a Mac, and what it's called. Then the same for everybody else.
	const names: Record<string, [string, string, string, string]> = {
		cmd: ['⌘', 'Command', 'Ctrl', 'Control'],
		ctrl: ['⌃', 'Control', 'Ctrl', 'Control'],
		alt: ['⌥', 'Option', 'Alt', 'Alt'],
		shift: ['⇧', 'Shift', 'Shift', 'Shift'],
		enter: ['⏎', 'Return', 'Enter', 'Enter'],
		backspace: ['⌫', 'Delete', 'Backspace', 'Backspace'],
		tab: ['⇥', 'Tab', 'Tab', 'Tab'],
		up: ['↑', 'Up arrow', '↑', 'Up arrow'],
		down: ['↓', 'Down arrow', '↓', 'Down arrow'],
		left: ['←', 'Left arrow', '←', 'Left arrow'],
		right: ['→', 'Right arrow', '→', 'Right arrow']
	};
</script>

<script lang="ts">
	import { onMount } from 'svelte';

	export interface KbdShortcutProps {
		/** The keys, with spaces between them: "Cmd Shift P". Put "then" between keys that are pressed one after the other. */
		keys: string;
		/** Say which computer it's for, if you know. Otherwise we find out in the browser. */
		mac?: boolean;
	}

	let { keys, mac }: KbdShortcutProps = $props();

	let looksLikeMac = $state<boolean>();
	onMount(() => {
		looksLikeMac = /Mac|iP(hone|ad|od)/.test(navigator.platform);
	});

	// Until we know, we guess that it isn't a Mac.
	const onMac = $derived(mac ?? looksLikeMac ?? false);
	const parts = $derived(
		keys.trim().split(/\s+/).map((key) => {
			const name = key.toLowerCase();
			const [macKey, macWord, otherKey, otherWord] = Object.hasOwn(names, name) ? names[name] : [key, key, key, key];
			return { drawn: onMac ? macKey : otherKey, word: onMac ? macWord : otherWord, same: macKey === otherKey };
		})
	);
	const guessing = $derived(mac === undefined && looksLikeMac === undefined && parts.some((part) => !part.same));
</script>

<!-- Keys stay in the order you press them, even on a page that's written from right to left. -->
<kbd class={['shortcut', { guessing }]} dir="ltr">
	<!-- The words are for screen readers, which can't be trusted to know what ⌘ is called. -->
	<span class="spoken">{parts.map((part) => part.word).join(' ')}</span>
	{#each parts as { drawn }, i (i)}
		{#if drawn === 'then'}
			<span aria-hidden="true">then</span>
		{:else}
			{#if i > 0 && !onMac && parts[i - 1].drawn !== 'then'}<span aria-hidden="true">+</span>{/if}
			<span class="key" aria-hidden="true">{drawn}</span>
		{/if}
	{/each}
</kbd>

<style>
	/* Everything takes its size and colour from the words around it. */
	.shortcut {
		position: relative;
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25em;
		font: inherit;
		font-size: 0.875em;
		vertical-align: middle;
	}

	.key {
		box-sizing: border-box;
		min-width: 1.75em;
		padding: 0.2em 0.4em;
		border: 1px solid;
		border-color: color-mix(in srgb, currentColor 40%, transparent);
		border-bottom-width: 3px;
		border-radius: 0.35em;
		background: color-mix(in srgb, currentColor 6%, transparent);
		font-family: system-ui, sans-serif;
		font-weight: 600;
		line-height: 1.2;
		text-align: center;
		white-space: nowrap;
	}

	/* We don't know which computer it is yet, so wait a moment instead of showing the wrong keys.
	   If the JavaScript never comes, they appear after a second. */
	.guessing {
		animation: wait 1ms 1s backwards;
	}
	@keyframes wait {
		from {
			visibility: hidden;
		}
	}

	.spoken {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		user-select: none;
	}
</style>
