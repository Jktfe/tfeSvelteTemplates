<!-- PaintChart — press a paint sample to copy its hex value. No dependencies. -->
<script lang="ts" module>
	export type Paint = { name: string; hex: string };

	export const seaside: Paint[] = [
		{ name: 'Clotted Cream', hex: '#F7E7BE' },
		{ name: 'Peach Melba', hex: '#FFAE89' },
		{ name: 'Punch & Judy', hex: '#CB4437' },
		{ name: 'Sea Glass', hex: '#ACD6C7' },
		{ name: 'Beach Hut', hex: '#32888A' },
		{ name: 'High Tide', hex: '#123F52' },
	];

	// Choose the higher contrast between black and white, using relative luminance.
	export function ink(hex: string) {
		const channels = hex.slice(1).match(/../g)!.map(pair => {
			const c = parseInt(pair, 16) / 255;
			return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
		});
		const light = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
		return (light + 0.05) / 0.05 > 1.05 / (light + 0.05) ? '#000' : '#fff';
	}
</script>

<script lang="ts">
	import { onDestroy } from 'svelte';

	interface Props {
		paints?: Paint[];
		title?: string;
	}

	let { paints = seaside, title = 'A day at the seaside' }: Props = $props();
	const id = $props.id();
	const samples = $derived(paints.map(paint => ({ paint, valid: /^#[\da-f]{6}$/i.test(paint.hex) })));
	let feedback = $state<{ index: number; hex: string; name: string; ok: boolean }>();
	let currentPaint = $derived(feedback && paints[feedback.index]);
	let result = $derived(currentPaint?.hex === feedback?.hex && currentPaint?.name === feedback?.name ? feedback : undefined);
	let timer: ReturnType<typeof setTimeout>;
	let request = 0;

	onDestroy(() => {
		request++;
		clearTimeout(timer);
	});

	async function copy(paint: Paint, index: number) {
		const current = ++request;
		clearTimeout(timer);
		feedback = undefined;
		const { name, hex } = paint;
		try {
			await navigator.clipboard.writeText(hex);
			if (current !== request) return;
			feedback = { index, name, hex, ok: true };
			timer = setTimeout(() => (feedback = undefined), 1800);
		} catch {
			if (current !== request) return;
			feedback = { index, name, hex, ok: false };
		}
	}
</script>

<section class="chart" aria-labelledby={id}>
	<h2 {id}>{title}</h2>
	{#if paints.length}
		<p>Choose a colour to copy its hex value.</p>
	{:else}
		<p>No colours in this collection.</p>
	{/if}
	<div class="rack">
		{#if result?.ok}
			{#key result}
				<span class="wash" aria-hidden="true" style:background-color={result.hex}></span>
			{/key}
		{/if}
		{#each samples as { paint, valid }, i (i)}
			<button
				type="button"
				disabled={!valid}
				aria-label={valid ? 'Copy ' + paint.name + ' ' + paint.hex : paint.name + ' — invalid colour'}
				onclick={() => copy(paint, i)}
			>
				<span class="sample">
					<span class="paint" style:background-color={valid ? paint.hex : 'transparent'}
						style:color={valid ? ink(paint.hex) : 'inherit'}>
						<span>{String(i + 1).padStart(2, '0')}</span>
						{#if result?.ok && result.index === i}
							<strong>Copied</strong>
						{:else if valid}
							<svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
								<rect x="7" y="7" width="11" height="11" rx="2" />
								<path d="M13 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h1" />
							</svg>
						{/if}
					</span>
					<span class="name">{paint.name}</span>
					<span class="hex">{valid ? paint.hex : 'Invalid hex'}</span>
				</span>
			</button>
		{/each}
	</div>
	<div role="status" class={result && !result.ok ? undefined : 'sr-only'}>
		{#if result?.ok}
			{result.name} copied, {result.hex}
		{:else if result}
			Clipboard unavailable. Select the value below to copy it.
		{/if}
	</div>
	{#if result && !result.ok}
		<input aria-label="Hex value to copy" readonly value={result.hex} onfocus={e => e.currentTarget.select()} />
	{/if}
</section>

<style>
	.chart {
		position: relative;
		color-scheme: light dark;
		background: light-dark(#eeeae2, #202125);
		color: light-dark(#262522, #fcf9f0);
		padding: clamp(0.8rem, 4%, 2rem);
		border-radius: 0.75rem;
		overflow-wrap: anywhere;
		font: 1rem/1.4 system-ui, sans-serif;
	}
	:global([data-theme='light']) .chart { color-scheme: light; }
	:global([data-theme='dark']) .chart { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .chart { color-scheme: light; }
	h2 { font: 500 clamp(1.65rem, 4vw, 2.4rem)/1.1 Georgia, serif; letter-spacing: -.035em; margin: 0; }
	p { font-size: .875rem; margin: .45rem 0 0; }
	.rack {
		position: relative;
		isolation: isolate;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, max(6.5rem, 30%)), 1fr));
		gap: .8rem;
		margin-top: 1.25rem;
	}
	button {
		display: grid;
		min-width: 0;
		padding: 0;
		background: none;
		border: none;
		color: #23211e;
		text-align: left;
		cursor: pointer;
		font: inherit;
		overflow-wrap: anywhere;
	}
	button:disabled { cursor: default; }
	.sample {
		display: flex;
		flex-direction: column;
		background: #fffefa;
		padding: .38rem;
		border-radius: .24rem;
		box-shadow: 0 1px 2px #18151026, 0 3px 9px #1815100a;
	}
	.paint {
		min-height: 5rem;
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: .3rem;
		padding: .5rem;
		border-radius: .12rem;
		box-shadow: inset 0 0 0 1px #0001;
		font: .8rem/1.3 ui-monospace, monospace;
	}
	.name { margin: .6rem .35rem .18rem; font-size: .94rem; font-weight: 650; line-height: 1.2; }
	.hex { margin: auto .35rem .25rem; font: .8rem/1.4 ui-monospace, monospace; color: #58554f; }
	button:focus-visible { outline: 3px solid light-dark(#1244ae, #b8ddff); outline-offset: 3px; }
	.wash { display: none; }
	@media (prefers-reduced-motion: no-preference) {
		.wash {
			display: block;
			position: absolute;
			inset: -.55rem;
			z-index: -1;
			border-radius: .5rem;
			pointer-events: none;
			animation: brush 1s ease-out both;
		}
		@keyframes brush {
			from { clip-path: inset(0 100% 0 0); opacity: .75; }
			45% { clip-path: inset(0); opacity: .75; }
			to { clip-path: inset(0); opacity: 0; }
		}
		.sample { transition: transform 160ms ease-out; }
		button:enabled:focus-visible .sample { transform: translateY(-.18rem); }
		@media (hover: hover) {
			button:enabled:hover .sample { transform: translateY(-.18rem); }
		}
	}
	[role='status'] { margin-top: 1rem; }
	.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
	input { font: inherit; max-width: 100%; box-sizing: border-box; }
</style>
