<!--
  AudioPlayer — plays a sound, with its name and a picture.

  The browser does the playing. We only draw the buttons, so they look the same everywhere.
  Until our JavaScript arrives, the browser shows buttons of its own.

  Press play on one, and any other AudioPlayer stops.

  To change the colour, set --player-colour.

  No dependencies beyond Svelte 5.
  Start with <AudioPlayer src="/my-song.mp3" title="My song" />.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { HTMLAudioAttributes } from 'svelte/elements';

	/** Anything else, such as `loop` or `preload`, goes straight to the <audio>. */
	export interface AudioPlayerProps extends Omit<HTMLAudioAttributes, 'src' | 'title' | 'controls'> {
		/** Where the sound is. */
		src: string;
		title: string;
		/** Who made it. */
		artist?: string;
		/** Where a square picture is. A phone's lock screen shows it too. */
		picture?: string;
		/** Draws something of your own in place of the picture. */
		cover?: Snippet;
		/** Starts with no sound. Use bind:muted to change it yourself. */
		muted?: boolean;
	}

	/** The one that's playing. Every AudioPlayer on the page shares this. */
	let playing: HTMLAudioElement | undefined;
</script>

<script lang="ts">
	let { src, title, artist, picture, cover, muted = $bindable(false), ...rest }: AudioPlayerProps = $props();

	let audio: HTMLAudioElement;
	// These start empty, so they're read from the <audio>. Somebody may have pressed play
	// before our JavaScript arrived, and starting at 0 would send it back to the beginning.
	let time = $state<number>();
	let length = $state<number>();
	let paused = $state<boolean>();
	/** Our buttons need JavaScript, so the browser's own are there until it arrives. */
	let ready = $state(false);
	let waiting = $state(false);
	let problem = $state('');

	const now = $derived(time ?? 0);
	/** How long it is. It's 0 until we know, and for a radio station, which never ends. */
	const end = $derived(length && Number.isFinite(length) ? length : 0);

	$effect(() => {
		ready = true;
		if (audio.error) failed(); // It may have gone wrong before we got here.
	});

	function failed() {
		paused = true; // Or the button would still say Pause.
		waiting = false;
		problem = 'This sound won’t load.';
	}

	async function press() {
		if (!paused) return audio.pause();
		if (audio.error) audio.load(); // Their connection may be back, so try again.
		problem = '';
		try {
			await audio.play();
		} catch (error) {
			// Browsers can refuse to start a sound. If it was the file, failed() says so.
			if ((error as Error).name === 'NotAllowedError') problem = 'Your browser stopped this from playing. Try pressing play again.';
		}
	}

	// When this one starts, stop the last one, and tell the phone's lock screen what's on.
	$effect(() => {
		if (paused !== false) return;
		if (playing !== audio) playing?.pause();
		playing = audio;
		if (navigator.mediaSession) {
			navigator.mediaSession.metadata = new MediaMetadata({ title, artist, artwork: picture ? [{ src: picture }] : [] });
		}
	});

	const goTo = (seconds: number) => (time = Math.min(end, Math.max(0, seconds)));

	// The browser's own steps are too small to hear, so the arrow keys jump 5 seconds.
	function onkeydown(event: KeyboardEvent) {
		const jump = Math.min(5, end / 10); // Less, if it's a short sound.
		if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') goTo(now - jump);
		else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') goTo(now + jump);
		else return;
		event.preventDefault();
	}

	// A finger moves the time as soon as it lands. If it turns out to be scrolling the
	// page, the browser sends pointercancel, and we put the time back.
	let landedAt = 0;

	/** 75 becomes 1:15. */
	function clock(seconds: number) {
		const [h, m, s] = [seconds / 3600, (seconds / 60) % 60, seconds % 60].map(Math.floor);
		const two = (n: number) => String(n).padStart(2, '0');
		return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
	}
</script>

<div class="player" role="group" aria-label={title}>
	<div class="top">
		{#if cover}
			<div class="picture">{@render cover()}</div>
		{:else if picture}
			<img class="picture" src={picture} alt="" />
		{/if}
		<div class="words">
			<p class="title">{title}</p>
			{#if artist}<p class="artist">{artist}</p>{/if}
		</div>
	</div>

	<div class="controls">
		<!-- `capture` on the end of ours means that your own onplay or onerror runs as well. -->
		<audio
			preload="metadata"
			{...rest}
			bind:this={audio}
			{src}
			controls={!ready}
			bind:currentTime={time}
			bind:duration={length}
			bind:paused
			{muted}
			onwaitingcapture={() => (waiting = true)}
			onplayingcapture={() => (waiting = false)}
			onpausecapture={() => (waiting = false)}
			onloadstartcapture={() => (problem = '')}
			onerrorcapture={failed}
		></audio>

		{#if ready}
			<button type="button" class="play" onclick={press} aria-label={paused ? 'Play' : 'Pause'}>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d={paused ? 'M8 5v14l11-7z' : 'M7 5h4v14H7zM13 5h4v14h-4z'} />
				</svg>
			</button>

			{#if end}
				<input
					type="range"
					max={end}
					step="any"
					value={now}
					style:--heard="{(now / end) * 100}%"
					aria-label="Time"
					aria-valuetext="{clock(now)} of {clock(end)}"
					oninput={(event) => goTo(event.currentTarget.valueAsNumber)}
					{onkeydown}
					onpointerdown={() => (landedAt = now)}
					onpointercancel={() => goTo(landedAt)}
				/>
			{/if}

			<button type="button" class="mute" onclick={() => (muted = !muted)} aria-label="Mute" aria-pressed={muted}>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="M4 9v6h4l5 5V4L8 9z" />
					<path class="line" d={muted ? 'm16 9 6 6m0-6-6 6' : 'M16 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13'} />
				</svg>
			</button>
		{/if}
	</div>

	<div class="below">
		<p role="status">{problem || (waiting ? 'Loading…' : '')}</p>
		<!-- Screen readers get this from the bar. -->
		{#if ready}<p class="time" aria-hidden="true">{clock(now)}{end ? ` / ${clock(end)}` : ''}</p>{/if}
	</div>
</div>

<style>
	/* It follows the page's theme, or the computer's if the page hasn't got one. */
	.player { color-scheme: light dark; }
	:global([data-theme='light']) .player { color-scheme: light; }
	:global([data-theme='dark']) .player { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .player { color-scheme: light; }

	.player {
		--colour: var(--player-colour, light-dark(#4f46e5, #a5b4fc));
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		padding: 1rem 1rem 0.5rem;
		border: 1px solid light-dark(#d5d9e2, #434959);
		border-radius: 1rem;
		background: light-dark(#fff, #1d212b);
		color: light-dark(#1f2430, #eceef4);
	}

	.top { display: flex; align-items: center; gap: 1rem; }

	.picture {
		flex: none;
		width: 4.5rem;
		height: 4.5rem;
		border-radius: 0.5rem;
		object-fit: cover;
		overflow: hidden;
	}

	.words { min-width: 0; }

	p { margin: 0; overflow-wrap: break-word; }
	.title { font-weight: 600; }
	.artist { font-size: 0.875em; opacity: 0.8; }
	/* There's always room for a message, so nothing jumps when one comes. */
	.below { display: flex; justify-content: space-between; gap: 1rem; min-height: 1.5em; font-size: 0.875em; line-height: 1.5; }

	/* The same height with the browser's buttons or ours, so nothing jumps when they swap. */
	.controls { display: flex; align-items: center; gap: 0.5rem; height: 3.5rem; }
	audio { width: 100%; height: 100%; }
	audio:not([controls]) { display: none; }

	button {
		flex: none;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		border: 1px solid transparent; /* High-contrast mode draws this in. */
		border-radius: 50%;
		background: none;
		color: inherit;
		cursor: pointer;
	}
	button:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
	.play { background: var(--colour); color: light-dark(#fff, #14181f); }
	.play:focus-visible { outline-color: light-dark(#1f2430, #eceef4); }
	svg { width: 1.5rem; height: 1.5rem; fill: currentColor; }
	.line { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }

	.time { flex: none; margin-inline-start: auto; font-variant-numeric: tabular-nums; } /* Every digit is as wide as the next, so it doesn't wobble. */
	.mute { margin-inline-start: auto; }

	/* A sound goes from left to right in every language, as it does on every other player. */
	.controls { direction: ltr; }

	input {
		appearance: none;
		flex: 1;
		width: 0; /* It takes whatever room is left. */
		height: 2.75rem; /* Easy to hit with a thumb. */
		margin: 0;
		background: linear-gradient(to right, var(--colour) var(--heard), var(--still-to-come, light-dark(#c3c9d6, #555c70)) 0) center / 100% 0.375rem no-repeat;
		cursor: pointer;
		touch-action: pan-y; /* Sideways moves the time. Up and down scrolls the page. */
	}
	input:focus-visible { outline: 2px solid currentColor; border-radius: 0.5rem; }
	@media (forced-colors: active) {
		input { forced-color-adjust: none; --colour: Highlight; --still-to-come: GrayText; } /* High contrast would hide the line. */
	}
	/* The same handle twice, as browsers skip a rule if they don't know every name in it. */
	input::-webkit-slider-thumb { appearance: none; box-sizing: border-box; width: 1.125rem; height: 1.125rem; border: 3px solid var(--colour); border-radius: 50%; background: #fff; }
	input::-moz-range-thumb { box-sizing: border-box; width: 1.125rem; height: 1.125rem; border: 3px solid var(--colour); border-radius: 50%; background: #fff; }
</style>
