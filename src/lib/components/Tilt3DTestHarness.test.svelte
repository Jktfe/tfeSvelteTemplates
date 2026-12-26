<!-- Puts a card inside Tilt3D, for Tilt3D.test.ts. -->
<script lang="ts">
	import Tilt3D, { type Tilt3DProps } from './Tilt3D.svelte';

	let props: Omit<Tilt3DProps, 'children'> = $props();
</script>

<Tilt3D {...props}>
	<div style="border-radius: 16px">Tilt me</div>
</Tilt3D>
