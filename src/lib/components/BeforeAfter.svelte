<!--
  BeforeAfter — two pictures in one frame, with a line you drag to compare them.

  You can press or drag anywhere on it, or use the arrow keys, Page Up, Page Down,
  Home and End. That's all the browser's own work: there's an invisible slider
  on top of the pictures, and the line follows it.

  Use two pictures of the same shape, or the second one gets cropped to match.

  No dependencies beyond Svelte 5.
  Start with:
    <BeforeAfter
      before="/messy.jpg" beforeAlt="A bedroom floor covered in clothes"
      after="/tidy.jpg" afterAlt="The same floor, with one sock"
    />
-->
<script lang="ts" module>
	export interface BeforeAfterProps {
		/** The picture on the left. */
		before: string;
		/** The picture on the right. */
		after: string;
		/** What's in the left picture, for people who can't see it. */
		beforeAlt: string;
		/** What's in the right picture, for people who can't see it. */
		afterAlt: string;
		/** The words in the left corner. */
		beforeLabel?: string;
		/** The words in the right corner. */
		afterLabel?: string;
		/** Where the line is, from 0 (far left) to 100 (far right). */
		position?: number;
	}
</script>

<script lang="ts">
	let {
		before,
		after,
		beforeAlt,
		afterAlt,
		beforeLabel = 'Before',
		afterLabel = 'After',
		position = $bindable(50)
	}: BeforeAfterProps = $props();

	/** Where the line was when a finger landed on it. */
	let landedAt = 50;
</script>

<div class="before-after" style:--line="{position}%">
	<img src={before} alt={beforeAlt} />
	<span class="label">{beforeLabel}</span>

	<!-- This lies on top of the first picture, and gets cut off at the line. -->
	<div class="after">
		<img src={after} alt={afterAlt} />
		<span class="label">{afterLabel}</span>
	</div>

	<!-- A finger moves the line as soon as it lands. If it turns out to be scrolling the page, the browser cancels, and the line goes back. -->
	<input
		type="range"
		step="any"
		aria-label="Slide between {beforeLabel} and {afterLabel}"
		aria-valuetext="{Math.round(position)}%"
		bind:value={position}
		onpointerdown={() => (landedAt = position)}
		onpointercancel={() => (position = landedAt)}
	/>

	<div class="line" aria-hidden="true">
		<svg viewBox="0 0 24 24"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5" /></svg>
	</div>
</div>

<style>
	.before-after {
		position: relative;
		width: 100%; /* Without this, a small picture makes it small in a flex row. */
		overflow: hidden;
	}

	img {
		display: block;
		width: 100%;
		/* Saves some space while the picture loads. Then it's the picture's own shape. */
		aspect-ratio: auto 3 / 2;
	}

	.after {
		position: absolute;
		inset: 0;
		clip-path: inset(0 0 0 var(--line));
	}
	.after img {
		height: 100%;
		object-fit: cover;
	}

	.label {
		position: absolute;
		top: 0.75rem;
		left: 0.75rem;
		box-sizing: border-box;
		max-width: calc(50% - 1rem); /* So the two never meet. */
		padding: 0.25rem 0.75rem;
		border-radius: 0.25rem;
		background: rgb(0 0 0 / 0.75);
		color: #fff;
		overflow-wrap: anywhere;
	}
	.after .label {
		right: 0.75rem;
		left: auto;
	}

	/* A slider's thumb stops half its width from each end. So this is one thumb wider
	   than the pictures, which lets the line go all the way to both edges. */
	input {
		--thumb: 3rem;
		position: absolute;
		top: 0;
		left: calc(var(--thumb) / -2);
		width: calc(100% + var(--thumb));
		height: 100%;
		margin: 0;
		appearance: none;
		-webkit-appearance: none;
		direction: ltr;
		opacity: 0;
		cursor: ew-resize;
		touch-action: pan-y; /* You can still scroll the page with a finger on the picture. */
	}
	/* The thumb is as tall as the picture, as iPhones only let you drag the thumb. */
	input::-webkit-slider-runnable-track {
		height: 100%;
	}
	input::-webkit-slider-thumb {
		-webkit-appearance: none;
		width: var(--thumb);
		height: 100%;
	}
	input::-moz-range-thumb {
		width: var(--thumb);
		height: 100%;
		border: 0;
	}

	.line {
		position: absolute;
		top: 0;
		bottom: 0;
		left: var(--line);
		width: 4px;
		margin-left: -2px;
		background: #fff;
		box-shadow: 0 0 8px rgb(0 0 0 / 0.4);
		pointer-events: none;
	}
	svg {
		position: absolute;
		top: 50%;
		left: 50%;
		box-sizing: border-box;
		width: 3rem;
		padding: 0.5rem;
		border-radius: 50%;
		background: #fff;
		box-shadow: 0 2px 8px rgb(0 0 0 / 0.4);
		fill: none;
		stroke: #222;
		stroke-width: 2.5;
		transform: translate(-50%, -50%);
	}
	input:focus-visible + .line svg {
		outline: 4px solid #1d4ed8;
		outline-offset: 3px;
	}

	@media (prefers-reduced-motion: no-preference) {
		svg {
			transition: transform 0.2s;
		}
		input:active + .line svg {
			transform: translate(-50%, -50%) scale(0.85);
		}
	}
</style>
