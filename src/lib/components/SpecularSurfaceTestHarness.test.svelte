<!--
  Internal test harness for SpecularSurface — exists only so the test file
  can render the component with realistic snippet children + a controllable
  mode prop. Not exported, not used by the real app.
-->
<script lang="ts">
	import SpecularSurface from './SpecularSurface.svelte';
	import type { SpecularMode, SpecularIntensity } from './SpecularSurface.svelte';

	interface Props {
		intensity?: SpecularIntensity;
		mode?: SpecularMode;
		disabled?: boolean;
		size?: number;
		angle?: number;
	}

	let {
		intensity = 'normal',
		mode = 'always',
		disabled = false,
		size = 400,
		angle = 135
	}: Props = $props();
</script>

<SpecularSurface {intensity} {mode} {disabled} {size} {angle}>
	{#snippet children()}
		<div data-testid="child">Test content</div>
	{/snippet}
</SpecularSurface>
