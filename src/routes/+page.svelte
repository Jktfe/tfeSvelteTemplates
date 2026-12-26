<!--
	TFE / Svelte Templates — Editorial Home

	Structure:
	1. One-screen hero with live interactive playground (DotMatrixReveal, SplitFlap, BeforeAfter)
	2. Marquee ticker
	3. Section 01: Curated Showstoppers grid (8 standout components)
	4. Section 02: Searchable catalogue + category shelves
	5. Copy, customise, ship how-to
-->

<script lang="ts">
	import { afterNavigate, replaceState } from '$app/navigation';
	import {
		componentCategories,
		componentCount as total,
		type ComponentCatalogCategory,
		type ComponentCatalogItem
	} from '$lib/componentCatalog';
	import FilterChips from '$lib/components/FilterChips.svelte';
	import InfiniteCardSlider from '$lib/components/InfiniteCardSlider.svelte';
	import SegmentedControl from '$lib/components/SegmentedControl.svelte';
	import SplitFlap from '$lib/components/SplitFlap.svelte';

	// Lead the shelves with colourful visual categories rather than wireframes.
	const preferredOrder = [
		'Cards & Layout',
		'Ambient Surfaces',
		'Motion Primitives',
		'Text, Time & Content Motion',
		'Data & Visualisation',
		'Media & Portfolio',
		'Navigation & Shell',
		'Controls & Input',
		'Feedback & Identity',
		'Maps & Location',
		'Data-Backed Workflows',
		'Auth & OSS Demo'
	];
	const categories = [...componentCategories].sort((a, b) => {
		const ai = preferredOrder.indexOf(a.name);
		const bi = preferredOrder.indexOf(b.name);
		return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
	});

	function slugify(name: string): string {
		return name
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '');
	}

	function formatDepsBadge(item: ComponentCatalogItem): string {
		if (item.dependencies.length === 0) return '0 deps';
		if (item.dependencies.length <= 2) return item.dependencies.join(' · ');
		return `${item.dependencies[0]} +${item.dependencies.length - 1}`;
	}

	// Curated Showstoppers — eight visually memorable, practical components
	// surfaced right beneath the hero so visitors see the best work immediately.
	const showstopperSlugs = [
		'/globepresence',
		'/pathmarquee',
		'/wobble',
		'/photocube',
		'/domegallery',
		'/cardstack',
		'/animatedbeam',
		'/comicreader'
	] as const;

	interface FlatCatalogEntry {
		item: ComponentCatalogItem;
		category: ComponentCatalogCategory;
		number: string;
	}

	const allEntries: FlatCatalogEntry[] = [];
	const entryByHref: Record<string, FlatCatalogEntry> = {};
	for (const category of categories) {
		for (const item of category.components) {
			const entry: FlatCatalogEntry = {
				item,
				category,
				number: String(allEntries.length + 1).padStart(3, '0')
			};
			allEntries.push(entry);
			entryByHref[item.href] = entry;
		}
	}

	const showstoppers: FlatCatalogEntry[] = showstopperSlugs
		.map((slug) => entryByHref[slug])
		.filter((entry): entry is FlatCatalogEntry => entry !== undefined);

	// Hero live playground state — load only SplitFlap so the home page stays
	// fast and quiet, while letting visitors type their own words immediately.
	const splitFlapPresets = ['SVELTE 5', 'ZERO DEPS', 'COPY SHIP', 'GOLD UI'];
	let splitFlapInput = $state('SVELTE 5');
	let splitFlapField: HTMLInputElement;
	const splitFlapDisplay = $derived(
		(splitFlapInput.trim().toUpperCase().replace(/[^A-Z0-9 .,:!?\-+/]/g, '') || 'SVELTE 5')
			.slice(0, 10)
			.padEnd(10) // Always ten flaps, so the board never changes size.
	);

	// Flip once by itself, so people see what the board does. Leave it alone if they got there first.
	$effect(() => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const timer = setTimeout(() => {
			if (splitFlapInput === 'SVELTE 5' && document.activeElement !== splitFlapField) splitFlapInput = 'ZERO DEPS';
		}, 1500);
		return () => clearTimeout(timer);
	});

	// Shelf metadata and interactive filter/search state
	interface PreparedShelf {
		category: ComponentCatalogCategory;
		num: string;
		slug: string;
		sliderItems: { href: string; name: string; description: string; screenshot?: string; number: string; depsBadge: string }[];
	}

	let runningOffset = 0;
	const preparedShelves: PreparedShelf[] = categories.map((category, i) => {
		const offset = runningOffset;
		runningOffset += category.components.length;
		const slug = slugify(category.name);
		return {
			category,
			num: String(i + 1).padStart(2, '0'),
			slug,
			sliderItems: category.components.map((item, j) => ({
				href: item.href,
				name: item.name,
				description: item.description,
				screenshot: item.screenshot,
				number: String(offset + j + 1).padStart(3, '0'),
				depsBadge: formatDepsBadge(item)
			}))
		};
	});

	let selectedCategories = $state<string[]>([]);
	let quickSearch = $state('');

	// Keep the search in the address (`/?q=globe`), so people can share what they found.
	afterNavigate(({ to }) => {
		quickSearch = to?.url.searchParams.get('q') ?? '';
	});

	$effect(() => {
		const search = quickSearch.trim();
		// Wait for a pause in typing.
		const timer = setTimeout(() => {
			const url = new URL(window.location.href);
			if ((url.searchParams.get('q') ?? '') === search) return;
			if (search) url.searchParams.set('q', search);
			else url.searchParams.delete('q');
			replaceState(url, {});
		}, 300);
		return () => clearTimeout(timer);
	});

	const filterOptions = preparedShelves.map((shelf) => ({
		value: shelf.slug,
		label: shelf.category.name,
		count: shelf.category.components.length
	}));

	const visibleShelves = $derived(
		selectedCategories.length === 0
			? preparedShelves
			: preparedShelves.filter((shelf) => selectedCategories.includes(shelf.slug))
	);
	const showing = $derived(visibleShelves.reduce((sum, shelf) => sum + shelf.category.components.length, 0));

	const trimmedSearch = $derived(quickSearch.trim().toLowerCase());
	const searchMatches = $derived(
		trimmedSearch.length === 0
			? []
			: allEntries.filter(({ item, category }) => {
					const haystack =
						`${item.name} ${item.description} ${category.name} ${item.dependencies.join(' ')}`.toLowerCase();
					return haystack.includes(trimmedSearch);
				})
	);

	const shelfTabs = $state<Record<string, string>>(
		Object.fromEntries(preparedShelves.map((shelf) => [shelf.slug, 'open']))
	);


	const shelfToggles = [
		{ value: 'open', label: 'Open' },
		{ value: 'hidden', label: 'Hide' }
	];

	const ticker = [
		'Svelte 5 · Runes',
		'Accessibility wired',
		'TypeScript',
		'Zero-dep options',
		'Motion that doesn’t bounce',
		'Plain-file copy & paste',
		'Open source',
		'Built in Britain',
		'Copy · customise · ship'
	];
</script>

<svelte:head>
	<title>TFE / Svelte Templates — Component library, v2</title>
	<meta
		name="description"
		content="A working library of Svelte 5 components by @Jktfe. {total} parts across {categories.length} categories. Copy, customise, ship."
	/>
</svelte:head>

<div class="tfe-home" id="top">
	<!-- ===== Hero: fits inside one desktop viewport with live interactive playground ===== -->
	<header class="t-hero">
		<div class="t-hero__inner">
			<div class="t-hero__meta">
				<span><b>TFE</b> — Svelte 5 Templates</span>
				<span>{total} components · {categories.length} shelves</span>
				<span>Copy · paste · ship</span>
			</div>

			<div class="t-hero__grid">
				<div class="t-hero__copy">
					<h1 class="t-hero__headline">
						A Working<br />
						<span class="outline">Library&nbsp;of</span><br />
						<span class="accent">Svelte&nbsp;Parts.</span>
					</h1>

					<p class="t-hero__lede">
						<em>I’m @Jktfe.</em> Plain Svelte 5 components — runes, accessibility wired in, and
						readable source you can understand in one pass. <em>{total} parts,</em> ready to lift,
						adapt, and ship.
					</p>

					<div class="t-hero__actions">
						<a class="t-btn t-btn--primary" href="#showstoppers">
							See the showstoppers <span class="arrow" aria-hidden="true">↓</span>
						</a>
						<a class="t-btn t-btn--ghost" href="#components">
							Browse all {total} <span class="arrow" aria-hidden="true">→</span>
						</a>
						<a
							class="t-btn t-btn--ghost"
							href="https://github.com/Jktfe/tfeSvelteTemplates"
							target="_blank"
							rel="noopener noreferrer"
						>
							GitHub <span class="arrow" aria-hidden="true">↗</span>
						</a>
					</div>
				</div>

				<!-- Live playable hero playground — single component (SplitFlap) to keep the page fast -->
				<aside class="t-hero__stage" aria-label="Interactive SplitFlap preview">
					<div class="t-stage__bar">
						<span class="t-stage__label">
							<span class="t-stage__dot" aria-hidden="true"></span>
							Try it live · SplitFlap
						</span>
						<span class="t-pill-dep">0 deps · SVG and CSS</span>
					</div>

					<div class="t-stage__viewport">
						<div class="t-stage__flap">
							<div class="t-stage__flap-board">
								<span class="t-stage__flap-tag">NOW BOARDING · TYPE ANYTHING BELOW</span>
								<div class="t-stage__flap-row">
									<SplitFlap
										value={splitFlapDisplay}
										flipTime={60}
									/>
								</div>
							</div>

							<div class="t-stage__controls">
								<label class="t-stage__input-wrap">
									<span class="sr-only">Type up to 10 characters to flip the board</span>
									<input
										type="text"
										maxlength="10"
										class="t-stage__input"
										placeholder="Type your own…"
										bind:value={splitFlapInput}
										bind:this={splitFlapField}
									/>
								</label>
								<div class="t-stage__presets" role="group" aria-label="Quick phrases">
									{#each splitFlapPresets as phrase (phrase)}
										<button
											type="button"
											class={['t-stage__preset', splitFlapInput.trim().toUpperCase() === phrase && 'is-active']}
											onclick={() => (splitFlapInput = phrase)}
										>
											{phrase}
										</button>
									{/each}
								</div>
							</div>
						</div>
					</div>

					<div class="t-stage__foot">
						<span class="t-stage__hint">Type any word or tap a preset — respects reduced motion</span>
						<a class="t-stage__open" href="/splitflap">
							Code &amp; demo <span aria-hidden="true">→</span>
						</a>
					</div>
				</aside>
			</div>
		</div>
	</header>

	<!-- ===== Ticker ===== -->
	<div class="t-ticker" aria-hidden="true">
		<div class="t-ticker__track">
			{#each [0, 1, 2] as repeatIndex (repeatIndex)}
				<span class="t-ticker__group">
					{#each ticker as item (item)}
						<span>{item}</span><span class="dot">●</span>
					{/each}
				</span>
			{/each}
		</div>
	</div>

	<!-- ===== Section 01: Curated Showstoppers ===== -->
	<section id="showstoppers" class="t-showstoppers">
		<div class="t-wrap">
			<div class="t-section-head">
				<div>
					<div class="t-eyebrow">— Section · 01.00 · Hand-picked</div>
					<h2>Start with the<br />showstoppers.</h2>
				</div>
				<p class="t-section-head__copy">
					Eight standout parts that show what this library does best — crisp motion, clear source,
					and demos you can play with right away.
				</p>
			</div>

			<div class="t-show-grid">
				{#each showstoppers as entry (entry.item.href)}
					<a
						class="t-card t-card--show"
						href={entry.item.href}
						data-sveltekit-preload-data="hover"
					>
						<div class="t-card__shot">
							{#if entry.item.screenshot}
								<img src={entry.item.screenshot} alt="" loading="lazy" decoding="async" />
							{/if}
						</div>
						<div class="t-card__body">
							<h3 class="t-card__name">{entry.item.name}</h3>
							<p class="t-card__blurb">{entry.item.description}</p>
							<div class="t-card__foot">
								<span class="t-pill-dep">{formatDepsBadge(entry.item)}</span>
								<span class="t-card__view">
									Open demo <span class="arrow" aria-hidden="true">→</span>
								</span>
							</div>
						</div>
					</a>
				{/each}
			</div>
		</div>
	</section>

	<!-- ===== Section 02: Catalogue head + Quick search + Shelf filters ===== -->
	<section id="components" class="t-index-head">
		<div class="t-wrap">
			<div class="t-index-head__row">
				<div>
					<div class="t-eyebrow">— Section · 02.00</div>
					<h2>The catalogue.<br />{categories.length} shelves.</h2>
				</div>
				<div class="t-index-head__meta">
					<b>{total}</b>
					components on file
				</div>
			</div>

			<div class="t-search-row">
				<label class="t-search">
					<svg
						class="t-search__icon"
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<circle cx="11" cy="11" r="8" />
						<path d="m21 21-4.3-4.3" />
					</svg>
					<input
						type="search"
						class="t-search__input"
						aria-label="Search components by name or keyword"
						placeholder={`Filter all ${total} components by name or keyword… (or press ⌘K anywhere)`}
						bind:value={quickSearch}
					/>
					{#if quickSearch}
						<button
							type="button"
							class="t-search__clear"
							onclick={() => (quickSearch = '')}
						>
							Clear
						</button>
					{/if}
				</label>
			</div>

			{#if trimmedSearch.length === 0}
				<div class="t-filters">
					<FilterChips label="Which shelves?" options={filterOptions} bind:selected={selectedCategories} />
					<p class="t-filters__hint" role="status">
						{#if selectedCategories.length}{showing} of {total} components{:else}All {total} components{/if}
					</p>
				</div>
			{/if}
		</div>
	</section>

	<!-- ===== Instant search results grid OR category shelves ===== -->
	{#if trimmedSearch.length > 0}
		<section class="t-search-results" aria-live="polite">
			<div class="t-wrap">
				<p class="t-filters__hint">
					{searchMatches.length} {searchMatches.length === 1 ? 'match' : 'matches'} for “{quickSearch.trim()}”
				</p>
				{#if searchMatches.length > 0}
					<div class="t-show-grid t-search-results__grid">
						{#each searchMatches as entry (entry.item.href)}
							<a
								class="t-card"
								href={entry.item.href}
								data-sveltekit-preload-data="hover"
							>
								<div class="t-card__shot">
									<span class="t-card__badge">{entry.category.name}</span>
									{#if entry.item.screenshot}
										<img src={entry.item.screenshot} alt="" loading="lazy" decoding="async" />
									{/if}
								</div>
								<div class="t-card__body">
									<h3 class="t-card__name">{entry.item.name}</h3>
									<p class="t-card__blurb">{entry.item.description}</p>
									<div class="t-card__foot">
										<span class="t-pill-dep">{formatDepsBadge(entry.item)}</span>
										<span class="t-card__view">
											View <span class="arrow" aria-hidden="true">→</span>
										</span>
									</div>
								</div>
							</a>
						{/each}
					</div>
				{:else}
					<div class="t-empty">
						<p>
							No components match “{quickSearch.trim()}”.
							<button
								type="button"
								class="t-filters__reset"
								onclick={() => (quickSearch = '')}
							>
								Clear search
							</button>
						</p>
					</div>
				{/if}
			</div>
		</section>
	{:else}
		<!-- ===== Category shelves ===== -->
		{#each visibleShelves as shelf (shelf.slug)}
			<section
				id={`cat-${shelf.slug}`}
				class={['t-cat', shelfTabs[shelf.slug] === 'hidden' && 't-cat--collapsed']}
			>
				<div class="t-wrap">
					<div class="t-cat__head">
						<div class="t-cat__num">{shelf.num}</div>
						<div class="t-cat__title-block">
							<h3 class="t-cat__title">{shelf.category.name}</h3>
							<p class="t-cat__blurb">{shelf.category.summary}</p>
						</div>
						<div class="t-cat__meta">
							<div class="t-cat__count">
								<b>{String(shelf.category.components.length).padStart(2, '0')}</b>
								in this shelf
							</div>
							<div class="t-cat__toggle" aria-controls={`cat-body-${shelf.slug}`}>
								<SegmentedControl
									label={`${shelf.category.name} shelf`}
									options={shelfToggles}
									bind:value={shelfTabs[shelf.slug]}
								/>
							</div>
						</div>
					</div>
					{#if shelfTabs[shelf.slug] !== 'hidden'}
						<div class="t-cat__body" id={`cat-body-${shelf.slug}`}>
							<InfiniteCardSlider items={shelf.sliderItems} label={`${shelf.category.name} shelf`}>
								{#snippet children(item)}
									<a
										class="t-card t-card--slide"
										href={item.href}
										data-sveltekit-preload-data="hover"
									>
										<div class="t-card__shot">
											<span class="t-card__num">{item.number}</span>
											{#if item.screenshot}
												<img src={item.screenshot} alt="" loading="lazy" decoding="async" />
											{/if}
										</div>
										<div class="t-card__body">
											<h4 class="t-card__name">{item.name}</h4>
											<p class="t-card__blurb">{item.description}</p>
											<div class="t-card__foot">
												<span class="t-pill-dep">{item.depsBadge}</span>
												<span class="t-card__view">
													View <span class="arrow" aria-hidden="true">→</span>
												</span>
											</div>
										</div>
									</a>
								{/snippet}
							</InfiniteCardSlider>
						</div>
					{/if}
				</div>
			</section>
		{/each}

		{#if visibleShelves.length === 0}
			<section class="t-empty">
				<div class="t-wrap">
					<p>
						No shelves match the active filter.
						<button
							type="button"
							class="t-filters__reset"
							onclick={() => (selectedCategories = [])}
						>
							Clear filter
						</button>
					</p>
				</div>
			</section>
		{/if}
	{/if}

	<!-- ===== How-to ===== -->
	<section id="how" class="t-howto">
		<div class="t-wrap">
			<div class="t-howto__head">
				<h2>Copy, customise,<br />ship.</h2>
				<p>
					Three steps. The components are plain Svelte 5 files. Most need no packages. If one does,
					its page tells you which.
				</p>
			</div>
			<div class="t-howto__steps">
				<div class="t-step">
					<div class="t-step__num">01</div>
					<h3 class="t-step__title">Browse the shelf</h3>
					<p class="t-step__body">
						Find the component you want. Hit the demo, prod the controls, read the source.
					</p>
					<div class="t-step__code">/#showstoppers → /cardstack</div>
				</div>
				<div class="t-step">
					<div class="t-step__num">02</div>
					<h3 class="t-step__title">Copy the file</h3>
					<p class="t-step__body">
						Grab the .svelte file from src/lib/components/. Put it in the same folder in
						your project.
					</p>
					<div class="t-step__code">cp CardStack.svelte src/lib/components/</div>
				</div>
				<div class="t-step">
					<div class="t-step__num">03</div>
					<h3 class="t-step__title">Bend it to fit</h3>
					<p class="t-step__body">
						Wire your data, swap colours, tune the motion. Every file is written to be read by
						humans first.
					</p>
					<div class="t-step__code">{'<Component data={...} />'}</div>
				</div>
			</div>
		</div>
	</section>
</div>

<style>
	.tfe-home {
		background: var(--bg);
		color: var(--fg);
		font-family: var(--font-sans);
		line-height: var(--lh-loose);
		font-size: 16px;
	}

	.tfe-home :global(*) {
		box-sizing: border-box;
	}

	.tfe-home :global(::selection) {
		background: var(--accent);
		color: var(--accent-on);
	}

	.t-wrap {
		width: 100%;
		max-width: var(--container);
		margin: 0 auto;
		padding: 0 32px;
	}

	/* ============ Hero — theme-aware, one-screen fit ============ */
	.t-hero {
		background: var(--bg);
		color: var(--fg-1);
		position: relative;
		overflow: hidden;
		border-bottom: 1px solid var(--border);
	}
	.t-hero__inner {
		max-width: var(--container);
		margin: 0 auto;
		padding: 28px 32px 44px;
		position: relative;
	}
	.t-hero__meta {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-3);
		margin-bottom: 28px;
		padding-bottom: 12px;
		border-bottom: 1px solid var(--border);
	}
	.t-hero__meta span {
		white-space: nowrap;
	}
	.t-hero__meta b {
		color: var(--fg-1);
		font-weight: 500;
	}

	.t-hero__grid {
		display: grid;
		grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
		gap: 44px;
		align-items: center;
	}

	.t-hero__copy {
		display: flex;
		flex-direction: column;
		gap: 24px;
		min-width: 0;
	}

	.t-hero__headline {
		font-family: var(--font-display);
		font-weight: 400;
		font-size: clamp(46px, 5.6vw, 86px);
		line-height: 0.94;
		letter-spacing: 0.005em;
		text-transform: uppercase;
		margin: 0;
		color: var(--fg-1);
	}
	.t-hero__headline .accent {
		color: var(--accent);
	}
	.t-hero__headline .outline {
		color: transparent;
		-webkit-text-stroke: 1.5px var(--fg-1);
	}

	.t-hero__lede {
		font-size: clamp(16px, 1.35vw, 19px);
		line-height: 1.55;
		color: var(--fg-2);
		font-weight: 400;
		max-width: 48ch;
		margin: 0;
	}
	.t-hero__lede em {
		font-style: normal;
		color: var(--fg-1);
		font-weight: 600;
	}

	.t-hero__actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		align-items: center;
	}

	/* ============ Live playable hero stage ============ */
	.t-hero__stage {
		background: var(--surface);
		border: 1px solid var(--border-strong);
		border-radius: var(--r-3);
		box-shadow: var(--shadow-3);
		overflow: hidden;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.t-stage__bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 12px 16px;
		border-bottom: 1px solid var(--border);
		background: var(--surface-2);
		flex-wrap: wrap;
	}
	.t-stage__label {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-1);
		font-weight: 500;
	}
	.t-stage__dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: #16a34a;
		box-shadow: 0 0 0 3px rgba(22, 163, 74, 0.18);
	}
	.t-stage__viewport {
		padding: 16px;
		background: var(--bg);
	}
	.t-stage__flap {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		align-items: center;
		gap: 20px;
		padding: 28px 18px 22px;
		border-radius: var(--r-2);
		background: #0d1322;
		color: #f6f5f1;
		border: 1px solid rgba(148, 173, 218, 0.16);
	}
	.t-stage__flap-board {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14px;
		width: 100%;
	}
	/* The flaps shrink by themselves if there isn't room. */
	.t-stage__flap-row {
		max-width: 100%;
		font-size: 2.25rem;
		line-height: 1;
	}
	.t-stage__flap-tag {
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.18em;
		color: #94adda;
		text-transform: uppercase;
	}
	.t-stage__controls {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		width: 100%;
	}
	.t-stage__input-wrap {
		width: min(260px, 100%);
	}
	.t-stage__input {
		width: 100%;
		height: 38px;
		padding: 0 12px;
		border-radius: var(--r-2);
		border: 1px solid rgba(148, 173, 218, 0.35);
		background: rgba(255, 255, 255, 0.08);
		color: #ffffff;
		font-family: var(--font-mono);
		font-size: 13px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		text-align: center;
		outline: none;
	}
	.t-stage__input::placeholder {
		color: rgba(226, 232, 240, 0.55);
		text-transform: none;
		letter-spacing: 0.02em;
	}
	.t-stage__input:focus {
		border-color: #94adda;
		background: rgba(255, 255, 255, 0.14);
	}
	.t-stage__presets {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 6px;
	}
	.t-stage__preset {
		appearance: none;
		border: 1px solid rgba(148, 173, 218, 0.3);
		background: rgba(255, 255, 255, 0.06);
		color: #e2e8f0;
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.08em;
		padding: 5px 10px;
		border-radius: var(--r-pill);
		cursor: pointer;
		transition: background-color var(--dur-fast), border-color var(--dur-fast), color var(--dur-fast);
	}
	.t-stage__preset:hover {
		background: rgba(255, 255, 255, 0.14);
	}
	.t-stage__preset.is-active {
		background: #ffffff;
		color: #0d1322;
		border-color: #ffffff;
	}

	.t-stage__foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 11px 16px;
		border-top: 1px solid var(--border);
		background: var(--surface-2);
		font-size: 12.5px;
		color: var(--fg-2);
		flex-wrap: wrap;
	}
	.t-stage__hint {
		color: var(--fg-2);
	}
	.t-stage__open {
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--accent);
		text-decoration: none;
		font-weight: 600;
		white-space: nowrap;
	}
	.t-stage__open:hover {
		color: var(--accent-strong);
		text-decoration: underline;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.t-pill-dep {
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		padding: 2px 7px;
		border-radius: var(--r-1);
		border: 1px solid var(--border-strong);
		background: var(--surface-2);
		color: var(--fg-2);
		white-space: nowrap;
	}

	/* ============ Buttons ============ */
	.t-btn {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 12px 18px;
		font-family: var(--font-sans);
		font-size: 14px;
		font-weight: 500;
		letter-spacing: 0.01em;
		border-radius: var(--r-2);
		border: 1px solid transparent;
		text-decoration: none;
		transition: all var(--dur-fast) var(--ease-std);
		cursor: pointer;
	}
	.t-btn--primary {
		background: var(--fg-1);
		color: var(--bg);
		border-color: var(--fg-1);
	}
	.t-btn--primary:hover {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-on);
	}
	.t-btn--ghost {
		background: transparent;
		color: var(--fg-1);
		border-color: var(--border-strong);
	}
	.t-btn--ghost:hover {
		background: var(--surface-2);
		border-color: var(--fg-1);
	}
	.t-btn .arrow {
		display: inline-block;
		transition: transform var(--dur-fast);
	}
	.t-btn:hover .arrow {
		transform: translateX(2px);
	}

	/* ============ Ticker ============ */
	.t-ticker {
		background: var(--surface-2);
		color: var(--fg-3);
		font-family: var(--font-mono);
		font-size: 12px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		padding: 12px 0;
		overflow: hidden;
		border-bottom: 1px solid var(--border);
		position: relative;
	}
	.t-ticker__track {
		display: flex;
		gap: 56px;
		white-space: nowrap;
		width: max-content;
		animation: t-ticker-scroll 60s linear infinite;
	}
	.t-ticker__group {
		display: inline-flex;
		align-items: center;
		gap: 56px;
	}
	.t-ticker .dot {
		color: var(--accent);
	}
	@keyframes t-ticker-scroll {
		from {
			transform: translateX(0);
		}
		to {
			transform: translateX(-33.333%);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.t-ticker__track {
			animation: none;
		}
	}

	/* ============ Section 01: Showstoppers ============ */
	.t-showstoppers {
		padding: 72px 0 80px;
		background: var(--bg);
		border-bottom: 1px solid var(--border);
		scroll-margin-top: 72px;
	}
	.t-section-head {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: 32px;
		margin-bottom: 36px;
	}
	.t-eyebrow {
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--fg-3);
		margin-bottom: 12px;
	}
	.t-section-head h2,
	.t-index-head h2 {
		font-family: var(--font-display);
		font-weight: 400;
		font-size: clamp(36px, 4.6vw, 64px);
		line-height: 0.96;
		text-transform: uppercase;
		letter-spacing: 0.005em;
		margin: 0;
		color: var(--fg-1);
	}
	.t-section-head__copy {
		margin: 0;
		max-width: 44ch;
		font-size: 15px;
		line-height: 1.55;
		color: var(--fg-2);
	}
	.t-show-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 20px;
	}

	/* ============ Section 02: Catalogue head + inline search ============ */
	.t-index-head {
		padding: 72px 0 28px;
		border-bottom: 1px solid var(--border);
		background: var(--bg);
		scroll-margin-top: 72px;
	}
	.t-index-head__row {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: 32px;
		padding-bottom: 24px;
	}
	.t-index-head__meta {
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--fg-3);
		text-align: right;
		white-space: nowrap;
	}
	.t-index-head__meta b {
		display: block;
		font-size: 32px;
		color: var(--fg-1);
		font-family: var(--font-display);
		letter-spacing: 0.02em;
	}

	.t-search-row {
		margin-bottom: 18px;
	}
	.t-search {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0 14px;
		height: 44px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-2);
		background: var(--surface);
		color: var(--fg-2);
		max-width: 560px;
	}
	.t-search:focus-within {
		border-color: var(--accent);
		box-shadow: var(--focus-ring);
	}
	.t-search__icon {
		flex-shrink: 0;
		color: var(--fg-3);
	}
	.t-search__input {
		flex: 1;
		min-width: 0;
		border: 0;
		background: transparent;
		color: var(--fg-1);
		font: inherit;
		font-size: 14px;
		outline: none;
	}
	.t-search__input::placeholder {
		color: var(--fg-3);
	}
	.t-search__clear {
		border: 0;
		background: var(--surface-2);
		color: var(--fg-2);
		font-family: var(--font-mono);
		font-size: 11px;
		text-transform: uppercase;
		padding: 4px 8px;
		border-radius: var(--r-1);
		cursor: pointer;
	}
	.t-search__clear:hover {
		color: var(--fg-1);
	}

	.t-search-results {
		padding: 36px 0 72px;
		border-bottom: 1px solid var(--border);
	}
	.t-search-results__grid {
		margin-top: 20px;
	}

	.t-filters {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.t-filters__hint {
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-3);
		margin: 0;
	}
	.t-filters__reset {
		background: none;
		border: 0;
		padding: 0;
		color: var(--accent);
		font: inherit;
		text-transform: inherit;
		letter-spacing: inherit;
		cursor: pointer;
		text-decoration: underline;
	}
	.t-filters__reset:hover {
		color: var(--accent-strong);
	}

	/* ============ Categories ============ */
	.t-cat {
		border-bottom: 1px solid var(--border);
		padding: 56px 0 68px;
		scroll-margin-top: 96px;
	}
	.t-cat--collapsed {
		padding: 32px 0;
	}
	.t-cat__head {
		display: grid;
		grid-template-columns: 72px 1fr auto;
		gap: 28px;
		align-items: baseline;
		margin-bottom: 32px;
	}
	.t-cat--collapsed .t-cat__head {
		margin-bottom: 0;
	}
	.t-cat__title-block {
		min-width: 0;
	}
	.t-cat__num {
		font-family: var(--font-display);
		font-size: 52px;
		line-height: 1;
		color: var(--accent);
		letter-spacing: 0.02em;
	}
	.t-cat__title {
		font-family: var(--font-display);
		font-weight: 400;
		font-size: clamp(26px, 3.2vw, 40px);
		line-height: 1;
		text-transform: uppercase;
		letter-spacing: 0.005em;
		margin: 0 0 8px;
		color: var(--fg-1);
	}
	.t-cat__blurb {
		font-size: 15px;
		color: var(--fg-2);
		margin: 0;
		max-width: 56ch;
	}
	.t-cat__meta {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 10px;
		align-self: center;
		white-space: nowrap;
	}
	.t-cat__count {
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--fg-3);
		text-align: right;
	}
	.t-cat__count b {
		display: block;
		font-family: var(--font-display);
		font-size: 30px;
		color: var(--fg-1);
	}
	.t-cat__toggle {
		--segmented-colour: var(--accent);
		--segmented-ink: #fff;
		display: inline-flex;
		align-items: center;
	}
	.t-cat__body {
		--card-width: min(300px, 72vw);
		--card-tilt: 0deg;
		animation: t-cat-reveal var(--dur-base, 0.3s) var(--ease-std, ease-out);
	}
	@keyframes t-cat-reveal {
		from {
			opacity: 0;
			transform: translateY(-4px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.t-cat__body {
			animation: none;
		}
	}

	/* ============ Empty state ============ */
	.t-empty {
		padding: 64px 0;
		text-align: center;
		color: var(--fg-2);
		border-bottom: 1px solid var(--border);
	}
	.t-empty p {
		margin: 0;
	}

	/* ============ Component Cards ============ */
	.t-card {
		display: flex;
		flex-direction: column;
		border: 1px solid var(--border);
		background: var(--surface);
		border-radius: var(--r-2);
		overflow: hidden;
		text-decoration: none;
		color: inherit;
		position: relative;
		transition: border-color var(--dur-base) var(--ease-std),
			box-shadow var(--dur-base) var(--ease-std),
			transform var(--dur-base) var(--ease-std);
	}
	.t-card:hover {
		border-color: var(--fg-1);
		box-shadow: var(--shadow-2);
		transform: translateY(-2px);
	}
	.t-card__shot {
		aspect-ratio: 16 / 10;
		background: var(--surface-2);
		border-bottom: 1px solid var(--border);
		position: relative;
		overflow: hidden;
	}
	.t-card__shot img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center;
		display: block;
		transition: transform var(--dur-slow) var(--ease-out);
	}
	.t-card:hover .t-card__shot img {
		transform: scale(1.04);
	}
	.t-card__shot::before {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(180deg, transparent 62%, rgba(17, 19, 21, 0.1));
		pointer-events: none;
		z-index: 1;
	}
	.t-card__num,
	.t-card__badge {
		position: absolute;
		top: 10px;
		left: 10px;
		z-index: 2;
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--fg-1);
		background: color-mix(in srgb, var(--surface) 92%, transparent);
		backdrop-filter: blur(6px);
		padding: 3px 8px;
		border-radius: var(--r-1);
		border: 1px solid var(--border);
	}
	.t-card__body {
		padding: 16px 18px 18px;
		display: flex;
		flex-direction: column;
		gap: 6px;
		flex: 1;
	}
	.t-card__name {
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 22px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
		margin: 0;
		color: var(--fg-1);
		line-height: 1.05;
	}
	.t-card__blurb {
		font-size: 13.5px;
		line-height: 1.5;
		color: var(--fg-2);
		margin: 0;
		flex: 1;
	}
	.t-card__foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin-top: 8px;
		padding-top: 12px;
		border-top: 1px solid var(--border);
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--fg-3);
	}
	.t-card__view {
		color: var(--accent);
		font-weight: 600;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		white-space: nowrap;
	}
	.t-card:hover .t-card__view {
		color: var(--accent-strong);
	}
	.t-card__view .arrow {
		transition: transform var(--dur-fast);
	}
	.t-card:hover .t-card__view .arrow {
		transform: translateX(3px);
	}
	.t-card--slide {
		width: 100%;
		height: 100%;
	}
	.t-card--slide:hover {
		transform: none;
	}

	/* ============ How-to ============ */
	.t-howto {
		background: var(--surface-2);
		border-top: 1px solid var(--border);
		border-bottom: 1px solid var(--border);
		padding: 80px 0;
	}
	.t-howto__head {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 48px;
		align-items: end;
		margin-bottom: 40px;
	}
	.t-howto__head h2 {
		font-family: var(--font-display);
		font-weight: 400;
		font-size: clamp(36px, 4.6vw, 60px);
		line-height: 0.96;
		text-transform: uppercase;
		letter-spacing: 0.005em;
		margin: 0;
		color: var(--fg-1);
	}
	.t-howto__head p {
		font-size: 16px;
		color: var(--fg-2);
		margin: 0;
		max-width: 50ch;
		justify-self: end;
	}
	.t-howto__steps {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0;
		border-top: 2px solid var(--fg-1);
		border-bottom: 1px solid var(--border);
	}
	.t-step {
		padding: 28px 24px 32px;
		border-right: 1px solid var(--border);
		background: var(--surface);
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.t-step:last-child {
		border-right: 0;
	}
	.t-step__num {
		font-family: var(--font-display);
		font-size: 52px;
		line-height: 1;
		color: var(--accent);
		letter-spacing: 0.02em;
	}
	.t-step__title {
		font-family: var(--font-display);
		font-weight: 400;
		text-transform: uppercase;
		letter-spacing: 0.02em;
		font-size: 22px;
		margin: 0;
		color: var(--fg-1);
		line-height: 1.05;
	}
	.t-step__body {
		font-size: 14px;
		color: var(--fg-2);
		line-height: 1.55;
		margin: 0;
	}
	.t-step__code {
		margin-top: 8px;
		font-family: var(--font-mono);
		font-size: 12px;
		background: var(--tfe-ink);
		color: #c8d6ec;
		padding: 10px 14px;
		border-radius: var(--r-2);
		letter-spacing: 0.01em;
		white-space: pre;
		overflow-x: auto;
	}

	/* ============ Responsive ============ */
	@media (max-width: 1120px) {
		.t-show-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 980px) {
		.t-hero__grid {
			grid-template-columns: 1fr;
			gap: 28px;
		}
	}

	@media (max-width: 720px) {
		.t-wrap {
			padding: 0 20px;
		}
		.t-hero__inner {
			padding: 20px 20px 32px;
		}
		.t-hero__meta {
			flex-wrap: wrap;
			gap: 6px 14px;
			margin-bottom: 20px;
		}
		.t-section-head {
			flex-direction: column;
			align-items: flex-start;
			gap: 12px;
		}
		.t-show-grid {
			grid-template-columns: 1fr;
		}
		.t-index-head__row {
			flex-direction: column;
			align-items: flex-start;
			gap: 16px;
		}
		.t-index-head__meta {
			text-align: left;
		}
		.t-cat__head {
			grid-template-columns: 48px 1fr;
			gap: 14px;
		}
		.t-cat__num {
			font-size: 38px;
		}
		.t-cat__meta {
			grid-column: 1 / -1;
			flex-direction: row;
			justify-content: space-between;
			align-items: center;
			width: 100%;
		}
		.t-cat__count {
			text-align: left;
		}
		.t-howto__head {
			grid-template-columns: 1fr;
			gap: 16px;
		}
		.t-howto__head p {
			justify-self: start;
		}
		.t-howto__steps {
			grid-template-columns: 1fr;
		}
		.t-step {
			border-right: 0;
			border-bottom: 1px solid var(--border);
		}
		.t-step:last-child {
			border-bottom: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.t-card,
		.t-card__shot img,
		.t-card__view .arrow,
		.t-btn,
		.t-btn .arrow {
			transition: none;
		}
	}
</style>
