<!--
  EqualizerBars — little bars that dance, or move to real music.

  Give it an <audio> element, and the bars follow the sound. Without one, they
  just dance, which is handy for "now playing" or "working on it".

  They take their size and colour from the text around them. They're decoration,
  so say what's happening in words too. With less motion, they stand still.

  No dependencies beyond Svelte 5.
  Start with <EqualizerBars />, or:
    let audio = $state();
    <audio bind:this={audio} src="/tune.mp3" controls></audio>
    <EqualizerBars {audio} />
-->
<script lang="ts" module>
	export interface EqualizerBarsProps {
		/** The <audio> or <video> to listen to. */
		audio?: HTMLMediaElement;
		/** Stops the bars moving. The music carries on. */
		paused?: boolean;
		/** How many bars. */
		bars?: number;
	}

	// The browser only lets us tap into each player once, so remember the ones we've done.
	const listeners = new WeakMap<HTMLMediaElement, AnalyserNode>();
	let context: AudioContext;

	async function listenTo(audio: HTMLMediaElement) {
		context ??= new AudioContext();
		// Wait until this has really started. Tapping in any sooner could silence the music.
		await context.resume();
		let listener = listeners.get(audio);
		if (!listener) {
			listener = context.createAnalyser();
			listener.smoothingTimeConstant = 0.6; // A little livelier than usual, which is 0.8.
			context.createMediaElementSource(audio).connect(listener).connect(context.destination);
			listeners.set(audio, listener);
		}
		return listener;
	}
</script>

<script lang="ts">
	let { audio, paused = false, bars = 12 }: EqualizerBarsProps = $props();

	let audioPlaying = $state(false);
	/** How loud each bar's notes are, from 0 to 1. Empty until we can hear something. */
	let levels = $state.raw<number[]>([]);
	const moving = $derived(!paused && (!audio || audioPlaying));

	$effect(() => {
		if (!audio || paused) return;
		const player = audio;
		let frame = 0;

		async function start() {
			audioPlaying = true;
			const listener = await listenTo(player).catch(() => null);
			if (!listener) return; // We can't hear it, so the bars just dance.
			const sound = new Uint8Array(listener.frequencyBinCount);
			const perHertz = (sound.length * 2) / context.sampleRate;
			// Low notes are in the middle and high ones at both ends, from 80 to 1,280 hertz.
			// That's where most of a tune is. Any higher, and the end bars hardly ever move.
			const place = (outwards: number) => Math.floor(80 * 16 ** (outwards / bars) * perHertz);

			cancelAnimationFrame(frame);
			(function draw() {
				if (!audioPlaying) return;
				listener.getByteFrequencyData(sound);
				levels = Array.from({ length: bars }, (_, i) => {
					const outwards = Math.abs(2 * i + 1 - bars);
					const loudest = Math.max(...sound.slice(place(outwards), place(outwards + 2) + 1)) / 255;
					return loudest ** 4; // Makes quiet notes much shorter than loud ones, so you can see the beat.
				});
				frame = requestAnimationFrame(draw);
			})();
		}

		function stop() {
			cancelAnimationFrame(frame);
			audioPlaying = false;
			levels = [];
		}

		if (!player.paused) start();
		player.addEventListener('play', start);
		player.addEventListener('pause', stop); // This happens at the end of a tune, too.
		return () => {
			stop();
			player.removeEventListener('play', start);
			player.removeEventListener('pause', stop);
		};
	});
</script>

<span class={['bars', { dancing: moving && !levels.length }]} aria-hidden="true">
	{#each { length: bars }, i}
		<!-- Each bar dances at its own speed, so they never line up. -->
		<span style:--level={levels[i]} style:animation-duration="{0.5 + ((i * 7) % 5) * 0.13}s" style:animation-delay="{i * -0.37}s"></span>
	{/each}
</span>

<style>
	/* Sizes are in em, so the bars grow with the text around them. */
	.bars {
		display: inline-flex;
		align-items: flex-end;
		gap: 0.06em;
		max-width: 100%;
		height: 1em;
	}

	.bars > span {
		width: 0.14em;
		height: 100%;
		border-radius: 0.05em;
		background: currentColor;
		transform: scaleY(0.12);
		transform-origin: bottom;
	}

	@media (prefers-reduced-motion: no-preference) {
		.bars > span {
			transform: scaleY(max(0.12, var(--level, 0)));
			transition: transform 0.1s;
		}
		.dancing > span {
			animation: dance ease-in-out infinite alternate;
		}
	}

	/* Standing still, but not all the same height, so they still look like music. */
	@media (prefers-reduced-motion: reduce) {
		.bars > :nth-child(3n + 1) {
			transform: scaleY(0.45);
		}
		.bars > :nth-child(3n + 2) {
			transform: scaleY(0.9);
		}
		.bars > :nth-child(3n) {
			transform: scaleY(0.65);
		}
	}

	@keyframes dance {
		from {
			transform: scaleY(0.15);
		}
		40% {
			transform: scaleY(0.6);
		}
		60% {
			transform: scaleY(0.4);
		}
		to {
			transform: scaleY(1);
		}
	}
</style>
