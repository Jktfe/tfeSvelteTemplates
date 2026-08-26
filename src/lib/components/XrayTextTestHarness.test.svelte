<!--
  Internal test harness for XrayText. Not exported, not used by the
  real app. Renders XrayText with a bindable manualOpen + a small set
  of props the test file flips.
-->
<script lang="ts">
	import XrayText from './XrayText.svelte';
	import type { XrayPattern, XrayDensity, XrayReveal } from './XrayText.svelte';

	interface Props {
		text: string;
		revealText?: string;
		pattern?: XrayPattern;
		density?: XrayDensity;
		revealOn?: XrayReveal;
		manualOpen?: boolean;
		ariaLabel?: string;
	}

	let {
		text,
		revealText,
		pattern = 'dots',
		density = 'normal',
		revealOn = 'hover',
		manualOpen = $bindable(false),
		ariaLabel
	}: Props = $props();
</script>

<XrayText
	{text}
	{revealText}
	{pattern}
	{density}
	{revealOn}
	bind:manualOpen
	{ariaLabel}
/>
