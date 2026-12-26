<!-- A photograph develops once, after it has loaded and come into view. -->
<script lang="ts">
	interface Props {
		src: string;
		alt: string;
		duration?: number;
		threshold?: number;
		class?: string;
	}

	let { src, alt, duration = 2500, threshold = 0.2, class: className = '' }: Props = $props();
	let loaded = $state(false);
	let visible = $state(false);
	let failed = $state(false);

	// Each new photo gets its own observer. Either event can arrive first.
	function watchPhoto(image: HTMLImageElement) {
		loaded = image.complete && image.naturalWidth > 0;
		failed = image.complete && image.naturalWidth === 0;
		visible = false;

		const minimum = Math.max(0, Math.min(1, threshold));
		if (typeof IntersectionObserver === 'undefined') {
			visible = true;
			return;
		}

		const observer = new IntersectionObserver((entries) => {
			if (entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= minimum)) {
				visible = true;
				observer.disconnect();
			}
		}, { threshold: minimum });

		observer.observe(image);
		return () => observer.disconnect();
	}
</script>

<div class="negative-wrapper {className}" style:--dev-duration={duration + 'ms'}>
	{#if !loaded && !failed}
		<div class="placeholder" aria-hidden="true"></div>
	{/if}
	{#key src}
		<img
			{@attach watchPhoto}
			{src}
			{alt}
			loading="lazy"
			onload={() => { loaded = true; failed = false; }}
			onerror={() => failed = true}
			class={['development-img', failed && 'failed', loaded && visible && 'developed']}
		/>
	{/key}
</div>

<style>
	.negative-wrapper {
		position: relative;
		overflow: hidden;
		background: #111;
		color: white;
	}

	.placeholder {
		position: absolute;
		inset: 0;
		background: linear-gradient(110deg, #1f2937, #374151, #1f2937);
	}

	.development-img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	@media (prefers-reduced-motion: no-preference) {
		/* The first frame works even when the photo was already on screen at load. */
		.development-img:not(.developed, .failed) {
			filter: var(--negative);
		}

		.development-img {
			--negative: invert(1) contrast(1.2) sepia(0.3) blur(2px) grayscale(0.5);
		}

		.developed {
			animation: develop var(--dev-duration) cubic-bezier(0.25, 0.46, 0.45, 0.94);
		}

		@keyframes develop {
			from { filter: var(--negative); }
			to { filter: none; }
		}
	}
</style>
