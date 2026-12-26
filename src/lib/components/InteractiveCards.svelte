<!-- InteractiveCards fans out pictures, then sends them diagonally past as you scroll. Start with <InteractiveCards {projects} />, each with a title, and an image if you have one. Only Svelte 5 is needed. -->
<script module lang="ts">
	export interface InteractiveCardsProject {
		title: string;
		/** Leave it out to show a coloured tile with the title. */
		image?: string;
		artist?: string;
		accent?: string;
	}

	export interface InteractiveCardsProps {
		projects: InteractiveCardsProject[];
		scrollHeight?: string;
		onSelect?: (painting: InteractiveCardsProject) => void;
	}

	export function cardWidth(width: number, height: number) {
		// Steps keep prints large enough to tap on phones and cap their size on wide screens.
		const size = width < 480 ? 126 : width < 640 ? 153 : width < 768 ? 180 : width < 1024 ? 216 : 252;
		const factor = height < 700 ? 0.7 : height < 800 ? 0.8 : height < 900 ? 0.9 : 1;
		return Math.round(Math.min(size * factor, height * 0.4, width * 0.5));
	}

	export function pose(index: number, count: number, width: number, height: number, progress: number) {
		const phone = width < 768;
		const middle = (count - 1) / 2;
		const offset = index - middle;
		const unit = offset / (middle || 1);

		// The centre print sits highest. Each step away from it tilts and lowers the next one.
		const spread = width * Math.min(phone ? 0.1 : 0.09, 0.33 / (middle || 1));
		const fanX = width / 2 + offset * spread;
		const fanY = height * (0.5 + unit ** 2 * (phone ? 0.06 : 0.1));
		const angle = unit * Math.min(18, middle * (phone ? 4 : 5.5));
		const scale = phone ? 0.85 : 1;

		// Use the first fifth of the scroll to unfold the fan. Then loop the cards, one slot apart.
		const unfold = Math.min(progress * 5, 1);
		const travel = Math.max(0, (progress - 0.2) / 0.8);
		const t = (index / count + travel * 1.25) % 1;
		const margin = cardWidth(width, height);
		const lineX = width * (0.1 + 0.7 * t + Math.sin(t * Math.PI) * (phone ? 0.06 : 0.12));
		// Both ends are beyond the frame, so a card can wrap without crossing the visible stage.
		const lineY = t * (height + 2 * margin) - margin;

		return {
			x: fanX + (lineX - fanX) * unfold,
			y: fanY + (lineY - fanY) * unfold,
			angle: angle * (1 - unfold),
			scale: scale + (0.9 - scale) * unfold,
			layer: unfold > 0.5 ? Math.round(t * count) : count - Math.ceil(Math.abs(offset))
		};
	}
</script>

<script lang="ts">
	import { tick } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { SvelteSet } from 'svelte/reactivity';

	let { projects, scrollHeight = '300vh', onSelect }: InteractiveCardsProps = $props();
	let track: HTMLDivElement;
	let stage: HTMLElement;
	let dialog: HTMLDialogElement;
	let width = $state(0);
	let height = $state(0);
	let progress = $state(0);
	let ready = $state(false);
	let selected = $state.raw<InteractiveCardsProject>();
	let highlighted = $state<number | null>(null);
	const failed = new SvelteSet<string>();
	const moves = $derived(projects.length >= 3 && !prefersReducedMotion.current);
	const fan = $derived(ready && (moves || projects.length <= 9));
	const cards = $derived(projects.map((project, index) => ({
		project, ...pose(index, projects.length, width, height, moves ? progress : 0)
	})));

	$effect(() => {
		if (!projects.length || typeof IntersectionObserver === 'undefined') return;
		const scrollable = moves;
		let visible = false;

		function update() {
			if (!visible || document.hidden) return;
			const range = track.offsetHeight - stage.clientHeight;
			progress = scrollable && range > 0
				? Math.min(1, Math.max(0, -track.getBoundingClientRect().top / range))
				: 0;
		}

		const visibility = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			update();
		});
		visibility.observe(stage);
		const size = new ResizeObserver(update);
		size.observe(track);
		size.observe(stage);
		if (scrollable) window.addEventListener('scroll', update, { passive: true });
		document.addEventListener('visibilitychange', update);
		ready = true;

		return () => {
			visibility.disconnect();
			size.disconnect();
			window.removeEventListener('scroll', update);
			document.removeEventListener('visibilitychange', update);
		};
	});

	async function open(project: InteractiveCardsProject, button: HTMLButtonElement) {
		// Safari doesn't focus a tapped button. Give the dialog a place to return to.
		button.focus({ preventScroll: true });
		selected = project;
		await tick();
		dialog.showModal();
		onSelect?.(project);
	}
</script>

{#snippet painting(project: InteractiveCardsProject)}
	{#if !project.image || failed.has(project.image)}
		<span class="fallback" style:background-color={project.accent}>{project.title}</span>
	{:else}
		{#key project.image}
			<img src={project.image} alt="" draggable="false"
				onerror={event => failed.add(event.currentTarget.getAttribute('src') ?? '')} />
		{/key}
	{/if}
{/snippet}

<div bind:this={track} class={['track', { ready: fan }]} style:height={fan && moves ? scrollHeight : undefined}>
	<section bind:this={stage} bind:clientWidth={width} bind:clientHeight={height}
		class="stage" aria-label="Picture gallery" style:--size={cardWidth(width, height) + 'px'}>
		{#each cards as card, i (i)}
			<div class="card-slot" style:z-index={card.layer}
				style:transform={fan ? `translate(${card.x}px, ${card.y}px) translate(-50%, -50%) rotate(${card.angle}deg) scale(${card.scale})` : undefined}>
				<button type="button" class="painting" disabled={!ready}
					aria-label={'View ' + card.project.title + (card.project.artist ? ' by ' + card.project.artist : '')}
					aria-haspopup="dialog" onclick={event => open(card.project, event.currentTarget)}
					onmouseenter={() => highlighted = i} onmouseleave={() => highlighted = null}
					onfocus={() => highlighted = i} onblur={() => highlighted = null}>
					{@render painting(card.project)}
				</button>
				{#if !fan}<span>{card.project.title}</span>{/if}
			</div>
		{:else}
			<p>No pictures to show.</p>
		{/each}
		{#if fan && projects.length && (!moves || progress < 0.08)}
			<div class="caption" aria-hidden="true">
				{#if highlighted !== null && projects[highlighted]}
					{projects[highlighted].title}
				{:else}
					{moves ? 'Pick a picture or scroll ↓' : 'Pick a picture'}
				{/if}
			</div>
		{/if}
		<dialog bind:this={dialog} aria-label={selected?.title ?? 'Picture'}
			onclose={() => selected = undefined} onclick={event => { if (event.target === dialog) dialog.close(); }}>
			{#if selected}
				<figure>
					{@render painting(selected)}
					<figcaption>
						<h2>{selected.title}</h2>
						{#if selected.artist}<p>{selected.artist}</p>{/if}
						<button type="button" onclick={() => dialog.close()}>Back to collection</button>
					</figcaption>
				</figure>
			{/if}
		</dialog>
	</section>
</div>

<style>
	.track {
		color-scheme: light dark;
		color: light-dark(#25221d, #faf4ea);
		background: light-dark(#f3eee5, #1b1b1e);
		font-family: Georgia, serif;
	}
	:global([data-theme='light']) .track { color-scheme: light; }
	:global([data-theme='dark']) .track { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .track { color-scheme: light; }
	.stage {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
		gap: 1rem;
		text-align: center;
		isolation: isolate;
	}
	.ready .stage:has(.card-slot) {
		display: block;
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: clip;
		background: radial-gradient(ellipse at center, transparent 35%, #4725090d);
	}
	.ready .card-slot {
		position: absolute;
		left: 0;
		top: 0;
		width: var(--size);
	}
	/* A tab stop must stay reachable even when its painting is behind another one or off stage. */
	.ready .card-slot:has(:focus-visible) {
		z-index: 1000 !important;
		transform: translate(-50%, -50%) !important;
		top: 50%;
		left: 50%;
	}
	.painting {
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		border-radius: 6%;
		background: transparent;
		aspect-ratio: 3/4;
		color: inherit;
		box-shadow: 0 12px 30px #20150938, 0 1px 3px #23160342;
		cursor: zoom-in;
	}
	img, .fallback {
		display: block;
		width: 100%;
		height: 100%;
		border-radius: inherit;
		object-fit: cover;
	}
	.fallback {
		display: grid;
		place-items: center;
		box-sizing: border-box;
		background: #3c4358;
		color: white;
		padding: 0.75rem;
		overflow-wrap: anywhere;
	}
	@media (max-width: 480px) and (min-height: 680px) {
		.ready .stage .caption { bottom: 18%; }
	}
	@media (max-height: 480px) {
		.ready .stage .caption { bottom: 1%; font-size: 0.9rem; }
	}
	.caption {
		position: absolute;
		bottom: 12%;
		left: 50%;
		transform: translateX(-50%);
		width: max-content;
		max-width: 88%;
		padding: 0.45em 0.8em;
		border-radius: 1.5em;
		background: light-dark(#f3eee5ed, #1b1b1eed);
		font-size: clamp(1rem, 2vw, 1.35rem);
		font-style: italic;
		pointer-events: none;
		z-index: 1001;
	}
	button:focus-visible { outline: 3px solid currentColor; outline-offset: 4px; }
	dialog {
		max-width: min(90%, 65vh);
		max-height: 92dvh;
		box-sizing: border-box;
		border: 0;
		border-radius: 12px;
		color: inherit;
		background: light-dark(#fffaf3, #242428);
		padding: 0;
		margin: auto;
	}
	dialog::backdrop { background: #0e0c0add; }
	:global(html):has(.stage dialog[open]) { overflow: hidden; }
	figure { margin: 0; padding: clamp(12px, 3vmin, 28px); }
	figure img, figure .fallback { height: min(55dvh, 100vw); object-fit: contain; }
	h2 { margin: 1rem 0 0; font-size: clamp(1.3rem, 4vmin, 2rem); font-weight: normal; overflow-wrap: anywhere; }
	figcaption p { margin: 0.4rem 0 0; }
	figure button {
		color: inherit;
		background: transparent;
		font: 500 0.875rem system-ui, sans-serif;
		min-height: 44px;
		border-radius: 2rem;
		border: 1px solid currentColor;
		padding: 0.6rem 1rem;
		margin-top: 1rem;
		cursor: pointer;
	}
	@media (prefers-reduced-motion: no-preference) {
		.painting { transition: transform 180ms ease-out; }
		@media (hover: hover) {
			.card-slot:hover .painting { transform: translateY(-10%); }
		}
		dialog[open] { animation: lift 220ms ease-out; }
		@keyframes lift {
			from { opacity: 0; transform: translateY(12px) scale(0.96); }
		}
	}
</style>
