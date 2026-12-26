<!-- Hangs a bell on a Pendulum, for Pendulum.test.ts. -->
<script lang="ts">
	import Pendulum, { type PendulumProps } from './Pendulum.svelte';

	let props: Omit<PendulumProps, 'children'> = $props();
	let pendulum: Pendulum;

	export const swing = (direction?: number) => pendulum.swing(direction);
</script>

<Pendulum bind:this={pendulum} {...props}>
	<div>Bell</div>
</Pendulum>
