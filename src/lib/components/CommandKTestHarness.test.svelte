<!-- A small list, for CommandK.test.ts. -->
<script lang="ts">
	import CommandK, { type CommandItem } from './CommandK.svelte';

	let { action }: { action: () => void } = $props();

	const items: CommandItem[] = $derived([
		{ group: 'Pages', label: 'Home', href: '#home' },
		{ group: 'Pages', label: 'About', href: '#about', description: 'Who we are' },
		{ group: 'Actions', label: 'Wave', action }
	]);
</script>

<CommandK {items} label="Find anything" />
