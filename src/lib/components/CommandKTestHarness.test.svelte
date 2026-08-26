<!--
  Internal test harness for CommandK. Not exported, not used by the
  real app. Renders CommandK with caller-supplied sections; tests
  drive the dialog open/close via the global ⌘K keydown event (the
  same way a user would).
-->
<script lang="ts">
	import CommandK from './CommandK.svelte';

	interface CommandKItem {
		id: string;
		label: string;
		href?: string;
		action?: () => void;
		keywords?: string;
	}

	interface CommandKSection {
		id: string;
		label: string;
		icon?: string;
		items: CommandKItem[];
	}

	interface HarnessProps {
		placeholder?: string;
		sections?: CommandKSection[];
	}

	let {
		placeholder = 'Type to navigate…',
		sections = []
	}: HarnessProps = $props();
</script>

<CommandK {placeholder} {sections} />
