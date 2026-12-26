<script lang="ts">
	import SplitView from './SplitView.svelte';
	let { initial = 40 }: { initial?: number } = $props();
	let primarySize = $state(40);
	let collapsed = $state(false);
</script>

<button onclick={() => (primarySize = initial)}>Load</button>
<SplitView bind:primarySize bind:collapsed ariaLabel="Inbox width">
	{#snippet primary()}Inbox{/snippet}
	{#snippet secondary()}Message{/snippet}
</SplitView>
<output>{primarySize} {collapsed ? 'closed' : 'open'}</output>
