<!-- Test helper: a MorphingDialog with some content, for MorphingDialog.test.ts. -->
<script lang="ts">
	import MorphingDialog from './MorphingDialog.svelte';

	let { open = $bindable(false) }: { open?: boolean } = $props();
</script>

<button type="button" onclick={() => (open = !open)}>Outside button</button>

<MorphingDialog label="A goose" bind:open>
	{#snippet trigger(props)}
		<button {...props}>Open dialog</button>
	{/snippet}
	<h2>Dialog heading</h2>
	<input type="file" aria-label="Photo" />
</MorphingDialog>
