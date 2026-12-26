<!--
  RatingStars: stars to give a rating, or to show one.

    <RatingStars label="Rate the box" bind:value />
    <RatingStars label="Shoe box" value={4.3} readonly />

  Copy this file. It needs nothing else. RatingStars.md has the rest.
-->
<script lang="ts" module>
	export interface RatingStarsProps {
		/** What is being rated. Screen readers say this. */
		label?: string;
		/** The rating. 0 means none yet. Use bind:value. Halves and so on are for readonly. */
		value?: number;
		/** How many stars. */
		max?: number;
		/** Shows a rating, without letting anyone change it. */
		readonly?: boolean;
		/** What to call the answer in a form. */
		name?: string;
	}
</script>

<script lang="ts">
	let { label = 'Rating', value = $bindable(0), max = 5, readonly = false, name }: RatingStarsProps = $props();

	const id = $props.id();
	const start = value;
	const stars = $derived(Array.from({ length: max }, (_, i) => i + 1));
	const shown = $derived(Math.min(max, Math.max(0, value)));
	let row = $state<HTMLElement>();

	// A star's points are thin, so a part is drawn across its middle half. Otherwise 4.3 looks like 4.
	const filled = $derived.by(() => {
		const part = shown % 1;
		return Math.floor(shown) + (part && 0.25 + part / 2);
	});

	const group = {
		get picked() { return Math.round(value); },
		// Svelte sends null when a form's reset button is pressed, so go back to the start.
		set picked(next: number | null) { value = next ?? start; }
	};

	function clear() {
		value = 0;
		row?.querySelector('input')?.focus(); // Clear is about to hide, so don't leave the keyboard on it.
	}
</script>

{#snippet star()}
	<svg viewBox="0 0 24 24" aria-hidden="true">
		<path d="M12 2l2.95 6.18 6.79.99-4.91 4.79 1.16 6.76L12 17.77l-6.07 3.19 1.16-6.76L2.18 9.4l6.79-.99z" />
	</svg>
{/snippet}

{#if readonly}
	<span class="rating-stars picture" role="img" aria-label="{label}: {shown.toLocaleString('en-GB', { maximumFractionDigits: 1 })} out of {max}">
		<span class="outlines">
			{#each stars as n (n)}{@render star()}{/each}
		</span>
		<!-- The same stars again, solid, cut off at the rating. -->
		<span class="solid" style:width="{(filled / max) * 100}%">
			{#each stars as n (n)}{@render star()}{/each}
		</span>
	</span>
{:else}
	<fieldset class="rating-stars">
		<legend class="unseen">{label}</legend>
		<span class="tfe-stars-row" bind:this={row}>
			{#each stars as n (n)}
				<label>
					<input
						type="radio"
						name={name ?? id}
						value={n}
						defaultChecked={n === start}
						bind:group={group.picked}
						aria-label="{n} {n === 1 ? 'star' : 'stars'}"
					/>
					{@render star()}
				</label>
			{/each}
		</span>
		<button type="button" class={{ unused: !value }} onclick={clear}>Clear</button>
	</fieldset>
{/if}

<style>
	/* Light or dark: data-theme if the page sets one, otherwise the system. */
	:global([data-theme='light']) .rating-stars { color-scheme: light; }
	:global([data-theme='dark']) .rating-stars { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .rating-stars { color-scheme: light; }

	.rating-stars {
		color-scheme: light dark;
		margin: 0;
		padding: 0;
		border: 0;
	}

	path {
		fill: none;
		/* The line round every star, as yellow alone is too pale on white.
		   The colours are fallbacks, so that one set on anything around the stars wins. */
		stroke: var(--rating-star-edge, light-dark(#8a5a00, #fcd34d));
		stroke-width: 1.6;
		stroke-linejoin: round;
	}

	svg {
		width: 1.5em;
		height: 1.5em;
		flex: none;
	}

	/* A chosen star is solid, and so is every one before it. */
	label:has(:checked) path,
	label:has(~ label :checked) path,
	.solid path {
		fill: var(--rating-star-filled, #fbbf24);
	}

	/* While a mouse points at a star, the row shows that rating instead. */
	@media (hover: hover) {
		.tfe-stars-row:has(label:hover) label:not(:hover, :has(~ label:hover)) path { fill: none; }
		.tfe-stars-row label:hover path,
		.tfe-stars-row label:has(~ label:hover) path { fill: var(--rating-star-filled, #fbbf24); }
	}

	fieldset {
		position: relative; /* Keeps the unseen label inside a box that scrolls. */
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5em;
		min-width: 0;
		max-width: 100%;
	}

	.tfe-stars-row {
		display: flex;
		flex-wrap: wrap;
	}

	label {
		position: relative;
		display: grid;
		place-items: center;
		width: max(2.75rem, 1.8em); /* Room for a finger. */
		height: max(2.75rem, 1.8em);
		cursor: pointer;
	}

	/* Still there for the keyboard and screen readers, and as big as the star's square. */
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: inherit;
	}

	input:focus-visible + svg {
		outline: 2px solid;
		outline-offset: 3px;
		border-radius: 4px;
	}

	button {
		min-height: 2.75rem;
		padding: 0 0.6em;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 0.85em;
		text-decoration: underline;
		cursor: pointer;
	}

	/* Hidden, but still taking its space, so nothing moves when it appears. */
	.unused {
		visibility: hidden;
	}

	.picture {
		position: relative;
		display: inline-block;
		line-height: 0;
		vertical-align: middle;
	}

	.outlines,
	.solid {
		display: flex;
	}

	.solid {
		position: absolute;
		inset-block: 0;
		inset-inline-start: 0; /* The right-hand side, in right-to-left languages. */
		overflow: hidden;
	}

	.unseen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* High contrast: use the computer's own text colour. Solid and outline still differ. */
	@media (forced-colors: active) {
		.rating-stars {
			--rating-star-filled: CanvasText;
			--rating-star-edge: CanvasText;
		}
	}
</style>
