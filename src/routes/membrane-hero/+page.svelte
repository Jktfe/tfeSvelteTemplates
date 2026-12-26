<script lang="ts">
	import MembraneHero from '$lib/components/MembraneHero.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	const shell = catalogShellPropsForSlug('/membrane-hero')!;
</script>

<svelte:head>
	<title>MembraneHero — TFE / Svelte Templates</title>
	<meta name="description" content="Press the wallpaper. Something presses back." />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'CSS', 'Touch']}
	codeExplanation="The wallpaper is a button. The wallpaper swells under the mouse. Press with a finger, Enter or Space and a little shape pushes back. The heading and link sit outside the button."
>
	{#snippet demo()}
		<MembraneHero label="Press the wallpaper">
			<p class="mh-sign">House rules · No. 9</p>
			<h1>Please do not feed the wallpaper.</h1>
			<p>Pickle’s behind it. He says there’s been no tea.</p>
			<a href="/calendarheatmap">Check Pickle’s diary →</a>
			{#snippet behind()}
				<svg viewBox="0 0 100 100" width="72" height="72" fill="currentColor" aria-hidden="true">
					<ellipse cx="18" cy="40" rx="10" ry="15" transform="rotate(-26 18 40)" />
					<ellipse cx="38" cy="22" rx="10" ry="15" transform="rotate(-10 38 22)" />
					<ellipse cx="62" cy="22" rx="10" ry="15" transform="rotate(10 62 22)" />
					<ellipse cx="82" cy="40" rx="10" ry="15" transform="rotate(26 82 40)" />
					<path d="M50 44C33 44 12 75 23 85S40 84 50 84S68 95 77 85S67 44 50 44" />
				</svg>
			{/snippet}
		</MembraneHero>
	{/snippet}
</ComponentPageShell>

<style>
	.mh-sign {
		color: #ffda82;
		text-transform: uppercase;
		letter-spacing: 0.16em;
		font-weight: 700;
		font-size: 0.8rem;
	}
	h1 {
		font:
			bold clamp(1.8rem, 8cqi, 4.6rem)/1.02 Georgia,
			serif;
		max-width: 16ch;
		margin: 0.35em auto;
		letter-spacing: -0.035em;
		text-wrap: balance;
	}
	p {
		margin: auto;
		max-width: 39ch;
		line-height: 1.5;
	}
	a {
		display: inline-block;
		color: #ffda82;
		text-decoration: underline;
		text-underline-offset: 0.22em;
		padding: 0.75rem 0;
	}
	svg {
		color: #ffeab0;
		rotate: -14deg;
		filter: drop-shadow(0 3px 4px #003335);
	}
</style>
