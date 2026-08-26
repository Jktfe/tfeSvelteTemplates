<!--
  Internal test harness for SplitView — exists only so SplitView.test.ts
  can render a SplitView with realistic snippet children + a bindable
  primarySize that the test can read back from the DOM. Not exported,
  not used by the real app. Suffix `.test.svelte` keeps it co-located
  with SplitView.test.ts and out of the build.
-->
<script lang="ts">
	import SplitView from './SplitView.svelte';
	import type { SplitViewOrientation } from './SplitView.svelte';

	interface Props {
		orientation?: SplitViewOrientation;
		primarySize?: number;
		minPrimary?: number;
		maxPrimary?: number;
		collapsed?: boolean;
		ariaLabel?: string;
	}

	let {
		orientation = 'horizontal',
		primarySize = $bindable(280),
		minPrimary = 80,
		maxPrimary = Infinity,
		collapsed = $bindable(false),
		ariaLabel = 'Resize splitter'
	}: Props = $props();
</script>

<SplitView
	{orientation}
	bind:primarySize
	{minPrimary}
	{maxPrimary}
	bind:collapsed
	{ariaLabel}
>
	{#snippet primary()}
		<div data-testid="primary-content">primary</div>
	{/snippet}
	{#snippet secondary()}
		<div data-testid="secondary-content">secondary</div>
	{/snippet}
</SplitView>
