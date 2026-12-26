<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import AudioPlayer from '$lib/components/AudioPlayer.svelte';

	const shell = catalogShellPropsForSlug('/audioplayer')!;

	const tracks = [
		{ file: 'fridge', picture: 'kitchen', title: 'Fridge, 3am', artist: 'The Kitchen' },
		{ file: 'tap', picture: 'kettle', title: 'Tap (Extended Mix)', artist: 'The Kitchen, feat. Bathroom' },
		{ file: 'crisps', picture: 'library', title: 'Somebody Opening Crisps Quietly', artist: 'Row F' },
		// There's no such file, so this one shows what happens when a sound won't load.
		{ file: 'neighbours', picture: 'door', title: 'The Neighbours, Being Considerate', artist: 'Next Door' }
	];

	const codeExplanation =
		'The browser plays the sound, and AudioPlayer only draws the buttons. Until our JavaScript arrives, the browser shows buttons of its own, so there is always something to press. One variable is shared by every player on the page, and it remembers which one is playing, so that the next one can stop it.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Sound', 'Lock screen', 'Keyboard', 'Zero-dep']} {codeExplanation}>
	{#snippet demo()}
		<div class="demo">
			<section class="album">
				<h3>Relaxing Sounds to Keep You Awake</h3>
				<p>Various artists. Best played at 3am.</p>
				{#each tracks as { file, picture, title, artist } (file)}
					<AudioPlayer src="/audio/{file}.mp3" picture="/img/photos/{picture}.webp" {title} {artist} preload={file === 'neighbours' ? 'none' : 'metadata'} />
				{/each}
				<p>Play one, and the last one stops. If only that worked on the fridge.</p>
			</section>

			<section class="hold">
				<h3>Round and round, with a colour and a drawing of its own</h3>
				<AudioPlayer src="/audio/tap.mp3" title="You’re number 94 in the queue" loop>
					{#snippet cover()}<div class="phone"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 19c0-6 6-9 14-9s14 3 14 9l-7 2-2-5H19l-2 5ZM19 21l-7 18h24l-7-18M24 27a4 4 0 1 0 0 8a4 4 0 1 0 0-8" /></svg></div>{/snippet}
				</AudioPlayer>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>src</code></td><td><code>string</code></td><td>Required</td><td>Where the sound is.</td></tr>
				<tr><td><code>title</code></td><td><code>string</code></td><td>Required</td><td>What it’s called.</td></tr>
				<tr><td><code>artist</code></td><td><code>string</code></td><td>None</td><td>Who made it.</td></tr>
				<tr><td><code>picture</code></td><td><code>string</code></td><td>None</td><td>Where a square picture is. A phone’s lock screen can show it too.</td></tr>
				<tr><td><code>cover</code></td><td><code>Snippet</code></td><td>None</td><td>Draws something of your own in place of the picture.</td></tr>
				<tr><td><code>muted</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Starts with no sound. Use <code>bind:muted</code> to change it yourself.</td></tr>
				<tr><td>anything else</td><td></td><td></td><td>Goes to the <code>&lt;audio&gt;</code>, such as <code>loop</code>, <code>preload</code> or <code>onended</code>.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.demo { display: grid; grid-template-columns: minmax(0, 1fr); gap: 3rem; max-width: 36rem; margin-inline: auto; }
	section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
	h3, p { margin: 0; }
	.album h3 { font-size: 1.5rem; line-height: 1.2; }
	.album { --player-colour: light-dark(#10151f, #d9b45b); }
	.hold { --player-colour: light-dark(#8a6a1c, #d9b45b); }
	.phone { display: grid; place-items: center; height: 100%; background: #10151f; }
	.phone svg { width: 70%; height: 70%; fill: none; stroke: #d9b45b; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
</style>
