<!--
  ReadingTOC — a table of contents that builds itself from the headings on your
  page, and highlights the section you're reading.

  The entries are ordinary links, so the browser does the scrolling, the Back
  button works, and the keyboard carries on from the section you chose.

  Current browsers slide the highlight from link to link, using CSS anchor
  positioning. Older ones move it straight there.

  No dependencies beyond Svelte 5.
  Start with <ReadingTOC target="article" />.
-->
<script lang="ts" module>
	export interface Heading {
		id: string;
		text: string;
		/** 2 for an h2, 3 for an h3, and so on. */
		level: number;
	}

	export interface ReadingTOCProps {
		/** CSS selector for the part of the page to read headings from. */
		target?: string;
		/** Which headings to list: 2 means h2, 3 means h3. */
		levels?: number[];
		/** "rail" is a list beside the page, "top" a row of links, "drawer" a button in the corner. */
		variant?: 'rail' | 'top' | 'drawer';
		title?: string;
		/** Gap to leave above "rail" and "top". Raise it if your page has a fixed header. */
		offset?: string;
		/** Give the list yourself, and the links work before JavaScript loads. */
		headings?: Heading[];
	}
</script>

<script lang="ts">
	let {
		target = 'main',
		levels = [2, 3, 4],
		variant = 'rail',
		title = 'On this page',
		offset = '1rem',
		headings
	}: ReadingTOCProps = $props();

	const uid = $props.id();
	let nav = $state<HTMLElement>();
	let found = $state.raw<Heading[]>([]);
	let current = $state('');

	const list = $derived(headings ?? found);
	const topLevel = $derived(Math.min(...list.map((heading) => heading.level)));

	/** The id after the # in the address. */
	function chosenId() {
		const id = location.hash.slice(1);
		try {
			return decodeURIComponent(id);
		} catch {
			return id; // Not every % in an address is a code: "#100%" is fine as it is.
		}
	}

	/** Reads a CSS size such as "80px". Words such as "auto" count as 0. */
	const pixels = (value: string) => parseFloat(value) || 0;

	/** The space a page leaves for its own fixed header. */
	const headerSpace = () => pixels(getComputedStyle(document.documentElement).scrollPaddingTop);

	/** Links need an id to point at, so headings without one get one: "Getting started" becomes "getting-started". */
	function addId(heading: Element) {
		const words = heading.textContent!.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? ['section'];
		const name = words.join('-');
		let id = name;
		for (let n = 2; document.getElementById(id); n++) id = `${name}-${n}`;
		heading.id = id;

		// Someone may have followed a link to this section before it had an id.
		// Go there once the fonts are in, because they can move everything along.
		if (chosenId() === id) {
			document.fonts.ready.then(() => heading.scrollIntoView());
		}
	}

	// Read the headings now, and again whenever the page's content changes.
	$effect(() => {
		const page = document.querySelector(target);
		if (headings || !page) return;
		const selector = levels.map((level) => `h${level}`).join();

		function read() {
			const elements = [...page!.querySelectorAll(selector)].filter((el) => el.textContent!.trim());
			for (const el of elements) if (!el.id) addId(el);
			found = elements.map((el) => ({ id: el.id, text: el.textContent!.trim(), level: Number(el.tagName[1]) }));
		}

		read();
		const watcher = new MutationObserver(read);
		watcher.observe(page, { childList: true, subtree: true, characterData: true, attributeFilter: ['id'] });
		return () => watcher.disconnect();
	});

	/** The current section is the last one whose heading has reached the top of the window. */
	function findCurrent() {
		const page = document.documentElement;
		const header = headerSpace();
		const elements = list.map(({ id }) => document.getElementById(id)).filter((el) => el !== null);
		const reached = elements.filter(
			(el) => el.getBoundingClientRect().top <= header + pixels(getComputedStyle(el).scrollMarginTop) + 5
		);
		let section = reached.at(-1) ?? elements[0];

		// The last few headings can't reach the top, because the page runs out first.
		// At the very end, pick the one the reader chose, or else the last.
		const atEnd = page.scrollTop > 0 && page.scrollTop + page.clientHeight >= page.scrollHeight - 2;
		if (atEnd) {
			const chosen = elements.find((el) => el.id === chosenId());
			const onScreen = chosen && chosen.getBoundingClientRect().top >= 0;
			section = onScreen ? chosen : elements.at(-1)!;
		}
		current = section?.id ?? '';
	}

	$effect(findCurrent);

	// The row covers the top of the page, so make headings stop just below it.
	$effect(() => {
		if (variant !== 'top' || !nav) return;
		const row = nav;
		const elements = list.map(({ id }) => document.getElementById(id)).filter((el) => el !== null);
		const before = elements.map((el) => el.style.scrollMarginTop);

		function makeRoom() {
			const bottom = pixels(getComputedStyle(row).top) + row.offsetHeight + 8;
			for (const el of elements) el.style.scrollMarginTop = `${Math.max(0, bottom - headerSpace())}px`;
		}

		makeRoom(); // Straight away, because a shared link may be about to scroll.
		const watcher = new ResizeObserver(makeRoom);
		watcher.observe(row);
		watcher.observe(document.documentElement);

		return () => {
			watcher.disconnect();
			elements.forEach((el, i) => (el.style.scrollMarginTop = before[i]));
		};
	});

	/** Scrolls a long list so the current link stays in view. */
	function showCurrent() {
		const link = nav?.querySelector<HTMLElement>('[aria-current]');
		if (!nav || !link) return;
		nav.scrollTo({
			top: link.offsetTop - (nav.clientHeight - link.offsetHeight) / 2,
			left: link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2
		});
	}

	$effect(() => {
		if (current) showCurrent();
	});

	function closeDrawer(event: MouseEvent) {
		if (variant === 'drawer' && (event.target as Element).closest('a')) nav?.hidePopover();
	}
</script>

<svelte:window onscroll={findCurrent} onresize={findCurrent} onhashchange={findCurrent} />

{#if list.length}
	{#if variant === 'drawer'}
		<button class="toc-button" type="button" popovertarget="{uid}-toc">
			<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
				<path d="M4 6h16M4 12h16M4 18h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
			</svg>
			{title}
		</button>
	{/if}

	<!-- The click handler only closes the drawer. The links work without it. -->
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
	<nav
		bind:this={nav}
		id="{uid}-toc"
		class={['reading-toc', variant]}
		style:--offset={offset}
		aria-label={title}
		popover={variant === 'drawer' ? 'auto' : undefined}
		onclick={closeDrawer}
		ontoggle={showCurrent}
	>
		{#if variant !== 'top'}<p class="title">{title}</p>{/if}
		<ol>
			{#each list as { id, text, level } (id)}
				<li style:--depth={level - topLevel}>
					<a href="#{id}" aria-current={id === current ? 'location' : undefined}>{text}</a>
				</li>
			{/each}
		</ol>
	</nav>
{/if}

<style>
	.reading-toc,
	.toc-button {
		color-scheme: light dark;
		--text: light-dark(#4b5563, #b6bdc9);
		--strong: light-dark(#111827, #f9fafb);
		--accent: light-dark(#4338ca, #c7d2fe);
		--highlight: light-dark(#e0e7ff, #3730a3);
		--surface: light-dark(#ffffff, #1f2937);
		--line: light-dark(#e5e7eb, #374151);
		box-sizing: border-box;
		font-size: 0.875rem;
	}

	:global([data-theme='light']) :is(.reading-toc, .toc-button) {
		color-scheme: light;
	}
	:global([data-theme='dark']) :is(.reading-toc, .toc-button) {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) :is(.reading-toc, .toc-button) {
		color-scheme: light;
	}

	.reading-toc {
		position: relative;
		padding: 0.75rem;
		overflow: auto;
		overscroll-behavior: contain;
		border: 1px solid var(--line);
		border-radius: 0.75rem;
		background: var(--surface);
		color: var(--text);
	}

	.title {
		margin: 0 0 0.5rem;
		padding-inline: 0.625rem;
		color: var(--strong);
		font-weight: 600;
	}

	ol {
		position: relative;
		isolation: isolate;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		margin: 0;
		padding-inline-start: calc(var(--depth) * 0.875rem);
	}

	a {
		display: block;
		padding: 0.375rem 0.625rem;
		border-radius: 0.5rem;
		color: inherit;
		line-height: 1.35;
		text-decoration: none;
		overflow-wrap: anywhere;
	}

	a:hover {
		color: var(--strong);
		text-decoration: underline;
	}

	a:focus-visible,
	.toc-button:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}

	a[aria-current] {
		background: var(--highlight);
		color: var(--accent);
	}

	/* One highlight that slides, instead of each link lighting up in turn. */
	@supports (anchor-scope: all) {
		ol {
			anchor-scope: --current;
		}

		a[aria-current] {
			anchor-name: --current;
			background: none;
		}

		ol::after {
			content: '';
			position: absolute;
			z-index: -1;
			position-anchor: --current;
			top: anchor(top);
			left: anchor(left);
			width: anchor-size(width);
			height: anchor-size(height);
			border-radius: 0.5rem;
			background: var(--highlight);
		}
	}

	/* On a small screen the rail is a plain list, so it can't cover the page. */
	@media (min-width: 48rem) {
		.rail {
			position: sticky;
			top: var(--offset);
			align-self: start; /* In a grid or flex row, leaves it room to stick. */
			max-height: calc(100dvh - var(--offset) - 1rem);
		}
	}

	.top {
		position: sticky;
		z-index: 1;
		top: var(--offset);
		padding: 0.375rem;
		scrollbar-width: none;
	}

	.top ol {
		display: flex;
		width: max-content;
	}

	.top li {
		padding: 0;
	}

	.top a {
		white-space: nowrap;
	}

	.toc-button {
		position: fixed;
		z-index: 50;
		right: 1rem;
		bottom: 1rem;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.75rem 1rem;
		border: 1px solid var(--line);
		border-radius: 99px;
		background: var(--surface);
		box-shadow: 0 4px 16px rgb(0 0 0 / 0.2);
		color: var(--strong);
		font: inherit;
		font-size: 0.875rem;
		cursor: pointer;
	}

	.drawer {
		position: fixed;
		inset: auto 1rem 4.75rem auto;
		width: min(20rem, 100vw - 2rem);
		max-height: min(30rem, 100dvh - 6rem);
		margin: 0;
		box-shadow: 0 12px 40px rgb(0 0 0 / 0.25);
	}

	@media (prefers-reduced-motion: no-preference) {
		/* Glide only when a link in the list is used, not when the rest of the site scrolls. */
		:global(html):has(.reading-toc:is(:hover, :focus-within), .toc-button:focus) {
			scroll-behavior: smooth;
		}

		.reading-toc {
			scroll-behavior: smooth;
		}

		ol::after {
			transition: 0.25s ease-out;
			transition-property: top, left, width, height;
		}

		.drawer {
			transition: 0.2s ease-out;
			transition-property: opacity, translate;
		}

		@starting-style {
			.drawer:popover-open {
				opacity: 0;
				translate: 0 0.5rem;
			}
		}
	}

	@media print {
		.reading-toc,
		.toc-button {
			display: none;
		}
	}
</style>
