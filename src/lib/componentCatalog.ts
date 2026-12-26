	import type { NavItem } from '$lib/components/Navbar.svelte';

export interface ComponentCatalogItem {
	name: string;
	href: string;
	description: string;
	screenshot: string;
	themeSupport: 'light' | 'dual';
	source: string;
	docs: string;
	demo: string;
	/** npm packages to install. */
	dependencies: string[];
	/** Other files the component imports, which have to be copied with it. */
	files: string[];
	relatedFiles: string[];
	usage: string;
	agentHint?: string;
}

export interface ComponentCatalogCategory {
	name: string;
	summary: string;
	components: ComponentCatalogItem[];
}

export interface ComponentCatalogEntry {
	category: ComponentCatalogCategory;
	item: ComponentCatalogItem;
}

interface ComponentCatalogOptions {
	screenshotFile?: string;
	source?: string;
	docs?: string;
	demo?: string;
	themeSupport?: ComponentCatalogItem['themeSupport'];
	dependencies?: string[];
	files?: string[];
	relatedFiles?: string[];
	usage?: string;
	agentHint?: string;
}

const screenshot = (fileName: string) => `/ComponentScreenshots/${fileName}`;
/** Short way to list files inside src/lib/components. */
const inComponents = (...names: string[]) => names.map((name) => `src/lib/components/${name}`);
const componentFileName = (name: string) => name.replaceAll(' ', '');
const componentIdentifier = (name: string) =>
	name
		.replace(/[^a-zA-Z0-9]+/g, ' ')
		.trim()
		.split(/\s+/)
		.map((part) => (part ? `${part[0].toUpperCase()}${part.slice(1)}` : ''))
		.join('') || 'ComponentTemplate';

const component = (
	name: string,
	href: string,
	description: string,
	screenshotOrOptions: string | ComponentCatalogOptions = `${componentFileName(name)}Shot.webp`,
	options: ComponentCatalogOptions = {}
): ComponentCatalogItem => {
	const resolvedOptions =
		typeof screenshotOrOptions === 'string'
			? { ...options, screenshotFile: screenshotOrOptions }
			: screenshotOrOptions;
	const baseName = componentFileName(name);

	return {
		name,
		href,
		description,
		screenshot: screenshot(resolvedOptions.screenshotFile ?? `${baseName}Shot.webp`),
		themeSupport: resolvedOptions.themeSupport ?? 'light',
		source: resolvedOptions.source ?? `src/lib/components/${baseName}.svelte`,
		docs: resolvedOptions.docs ?? `src/lib/components/${baseName}.md`,
		demo: resolvedOptions.demo ?? `src/routes${href}/+page.svelte`,
		dependencies: resolvedOptions.dependencies ?? [],
		files: resolvedOptions.files ?? [],
		relatedFiles: resolvedOptions.relatedFiles ?? [],
		usage: resolvedOptions.usage ?? `<${componentIdentifier(name)} />`,
		agentHint: resolvedOptions.agentHint
	};
};

export const componentCategories: ComponentCatalogCategory[] = [
	{
		name: 'Navigation & Shell',
		summary: 'Application chrome, orientation, page position, and primary movement.',
		components: [
			component('Sidebar', '/sidebar', 'An app menu that folds to a narrow strip, with groups, and slides in on phones.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import { page } from '$app/state';
  import Sidebar from '#lib/components/Sidebar.svelte';

  // These links stay on this page, so you can try them straight away.
  // In your own site use real ones like '/reports', and page.url.pathname below.
  const links = [
    { label: 'Home', href: '#home' },
    { label: 'Reports', links: [
      { label: 'Sales', href: '#sales' },
      { label: 'Visitors', href: '#visitors' }
    ] },
    { label: 'Help', href: '#help' }
  ];
  const current = $derived(page.url.hash || '#home');
</script>

<div class="app">
  <Sidebar {links} activeHref={current} title="Acme" />
  <main>
    <h1>{current.slice(1)}</h1>
  </main>
</div>

<style>
  :global(body) { margin: 0; }
  .app { min-height: 100dvh; }
  main { flex: 1; padding: 1rem; }
  h1 { text-transform: capitalize; }
  @media (min-width: 641px) { .app { display: flex; } }
</style>`
			}),
			component('Navbar', '/navbar', 'A bar for the top of your site. Links that don’t fit move into a menu.', {
				themeSupport: 'dual',
				screenshotFile: 'NavBarShot.webp',
				agentHint: 'Copy Navbar.svelte alone. In SvelteKit, put it in src/routes/+layout.svelte with current={page.url.pathname}, where page comes from $app/state. Put search or account buttons between <Navbar> and </Navbar>.',
				usage: `<script lang="ts">
  import Navbar from '#lib/components/Navbar.svelte';
  import { page } from '$app/state';

  const links = [
    { label: 'Shops', href: '/shops' },
    { label: 'Things to do', href: '/things-to-do' },
    {
      label: 'The goose',
      links: [
        { label: 'Report a goose', href: '/goose/report' },
        { label: 'Sightings today', href: '/goose/sightings' }
      ]
    }
  ];
</script>

<Navbar name="Nether Wobbling" {links} current={page.url.pathname} />`
			}),
			component('SpeedDial', '/speeddial', 'A labelled button that fans out into shortcuts.', {
				themeSupport: 'dual',
				agentHint: 'Copy SpeedDial.svelte alone. Use a short visible label for each action and leave room for the open fan. Icons are text or Svelte snippets, not markup strings.',
				usage: `<script lang="ts">
  import SpeedDial from '#lib/components/SpeedDial.svelte';

  let attachment = $state('');
  const actions = [
    { id: 'photo', label: 'Photo', icon: '📷', onclick: () => (attachment = 'harbour.jpg') },
    { id: 'file', label: 'File', icon: '📄', onclick: () => (attachment = 'notes.pdf') },
    { id: 'link', label: 'Link', icon: '🔗', onclick: () => (attachment = 'Weekend itinerary') }
  ];
</script>

<div style="display: grid; justify-items: end; align-content: end; min-height: 11rem; padding: 1rem;">
  <SpeedDial {actions} type="quarter-circle" radius={104} buttonLabel="Attach" buttonIcon="📎" />
</div>
<p role="status">{attachment ? 'Attached: ' + attachment : 'No attachment yet.'}</p>`
			}),
			component('FloatingDock', '/floatingdock', 'Bottom navigation with named links and magnifying icons.', {
				usage: `<script lang="ts">
  import FloatingDock from '#lib/components/FloatingDock.svelte';
  import type { FloatingDockItem } from '#lib/components/FloatingDock.svelte';

  const items: FloatingDockItem[] = [
    { id: 1, title: 'Home', icon: home, href: '/' },
    { id: 2, title: 'Search', icon: search, href: '/search' },
    { id: 3, title: 'Letters', icon: letter, href: '/letters' }
  ];
</script>

{#snippet drawing(lines: string)}
  <svg viewBox="0 0 24 24" width="24" fill="none" stroke="currentColor" stroke-width="1.5">
    <path d={lines} />
  </svg>
{/snippet}
{#snippet home()}{@render drawing('M3 11 12 4l9 7M5 10v10h14V10')}{/snippet}
{#snippet search()}{@render drawing('M11 4a7 7 0 1 0 0 14 7 7 0 1 0 0-14M16 16l5 5')}{/snippet}
{#snippet letter()}{@render drawing('M3 6h18v12H3ZM3 6l9 7 9-7')}{/snippet}

<FloatingDock {items} activeHref="/" />`
			}),
			component('Drawer', '/drawer', 'Slide-in modal panel from any edge.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import Drawer from '#lib/components/Drawer.svelte';

  let open = $state(false);
</script>

<button type="button" onclick={() => (open = true)}>Open filters</button>

<Drawer bind:open position="right" size={380} ariaLabel="Filters">
  <div style="padding: 1.5rem">
    <h2>Filters</h2>
    <p>Put anything here. Press Esc or click outside to close.</p>
    <button type="button" onclick={() => (open = false)}>Done</button>
  </div>
</Drawer>`
			}),
			component('SplitView', '/splitview', 'Resize two working areas with a drag or the keyboard. In a narrow space they stack.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import SplitView from '#lib/components/SplitView.svelte';

  let share = $state(40);
</script>

<SplitView
  bind:primarySize={share}
  ariaLabel="Inbox width"
>
  {#snippet primary()}
    <p>Inbox · June</p>
  {/snippet}
  {#snippet secondary()}
    <p>Has anyone handed in the moon?</p>
  {/snippet}
</SplitView>`
			}),
			component('XrayText', '/xraytext', 'An X-ray drifts across your words and shows what they\'re hiding.', {
				screenshotFile: 'XrayTextShot.webp',
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/XrayText.test.ts', 'tests/xraytext.spec.ts'],
				usage: `<script lang="ts">
  import XrayText from '#lib/components/XrayText.svelte';
</script>

<h1><XrayText text="Just socks" revealText="28 cheeses" /></h1>`,
				agentHint: 'Give it two short phrases of about the same length. It takes its font, size and colour from whatever it is inside, and looks best large. Set --lens on a wrapper to change the size of the X-ray. It is a button, so do not put it inside a link or another button.'
			}),
			component('CommandK', '/commandk', 'Press ⌘K or Ctrl+K, type a few letters, and go to a page or do something.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/CommandK.test.ts', 'src/lib/components/CommandKTestHarness.test.svelte', 'tests/commandk.spec.ts'],
				usage: `<script lang="ts">
  import CommandK from '#lib/components/CommandK.svelte';

  let open = $state(false);

  const items = [
    // Change these to pages in your own site.
    { label: 'Home', href: '/' },
    { label: 'Print this page', action: () => window.print() },
    { label: 'Back to the top', action: () => window.scrollTo({ top: 0 }) }
  ];
</script>

<!-- ⌘K or Ctrl+K opens it. The button is for phones. -->
<button type="button" onclick={() => (open = true)}>Search</button>

<CommandK {items} bind:open />`,
				agentHint:
					'Put it in the root layout once. Phones have no ⌘ key, so always add a button that sets open to true. Give each item an href or an action, not both.'
			}),
			component('Breadcrumbs', '/breadcrumbs', 'Hierarchical path navigation with smart truncation.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
  import type { Crumb } from '#lib/components/Breadcrumbs.svelte';

  const items: Crumb[] = [
    { label: 'Home', href: '/' },
    { label: 'Components', href: '/components' },
    { label: 'Navigation', href: '/components/navigation' },
    { label: 'Breadcrumbs' }
  ];
</script>

<Breadcrumbs {items} separator="/" maxVisible={4} />`
			}),
			component('Pagination', '/pagination', 'Page-number navigation with ellipsis handling.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import Pagination from '#lib/components/Pagination.svelte';

  let page = $state(1);
  const totalPages = 12;
</script>

<Pagination
  bind:page
  {totalPages}
  siblings={1}
  onChange={(p) => console.log('navigate to page', p)}
/>`
			}),
			component('ReadingTOC', '/readingtoc', 'A table of contents that builds itself, and shows where you are.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/ReadingTOC.test.ts', 'tests/reading-toc.spec.ts'],
				usage: `<script lang="ts">
  import ReadingTOC from '#lib/components/ReadingTOC.svelte';

  const days = ['The harbour', 'The long hill', 'The lost map', 'The kind farmer', 'The storm', 'Home again'];
</script>

<div class="page">
  <ReadingTOC target="article" />

  <article>
    <h1>A long walk</h1>
    {#each days as day}
      <h2>{day}</h2>
      {#each { length: 5 } as _}
        <p>We walked until the path ran out, then sat down and ate our sandwiches.</p>
      {/each}
    {/each}
  </article>
</div>

<style>
  /* The list goes beside the article, or above it on a phone. */
  @media (min-width: 48rem) {
    .page {
      display: grid;
      grid-template-columns: 14rem minmax(0, 1fr);
      gap: 2rem;
    }
  }
</style>`,
				agentHint:
					'Set target to a CSS selector for the article. The entries are real anchor links. If the page has a fixed header, set offset, and scroll-padding-top on html, to at least its height.'
			}),
			component('ScrollShadows', '/scrollshadows', 'Automatically cast edge shadows that fade in and out to indicate scrollable overflow.', {
				usage: `<script lang="ts">
  import ScrollShadows from '#lib/components/ScrollShadows.svelte';
</script>

<!-- Give it a height, so there is something to scroll. -->
<div class="box">
  <ScrollShadows direction="vertical" shadowSize="40px">
    {#each { length: 20 }, index}
      <p>Item {index + 1}</p>
    {/each}
  </ScrollShadows>
</div>

<style>
  .box { height: 240px; max-width: 320px; }
</style>`
			}),
			component('ScrollProgressBar', '/scrollprogressbar', 'A bar that fills as you read down the page.', {
				relatedFiles: ['src/lib/components/ScrollProgressBar.test.ts', 'tests/scroll-progress.spec.ts'],
				usage: `<script lang="ts">
  import ScrollProgressBar from '#lib/components/ScrollProgressBar.svelte';
</script>

<ScrollProgressBar color="linear-gradient(90deg, #6366f1, #ec4899, #f59e0b)" />

<article>
  <h1>A long walk</h1>
  {#each { length: 12 } as _, day}
    <h2>Day {day + 1}</h2>
    <p>We walked until the path ran out, then sat down and ate our sandwiches.</p>
  {/each}
</article>`,
				agentHint:
					'The bar only shows on a page long enough to scroll. For one scrolling box, use follow="box" and put the bar directly inside that box.'
			}),
			component('StaggeredMenu', '/staggeredmenu', 'Navigation list whose links cascade in one after another on open.', {
				screenshotFile: 'StaggeredMenuShot.webp',
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/StaggeredMenu.test.ts'],
				usage: `<script lang="ts">
  import StaggeredMenu from '#lib/components/StaggeredMenu.svelte';
  import type { MenuItem } from '#lib/components/StaggeredMenu.svelte';

  let open = $state(false);

  const items: MenuItem[] = [
    { href: '/', label: 'Home', active: true },
    { href: '/work', label: 'Work' },
    { href: '/about', label: 'About' },
    { href: '/contact', label: 'Contact' }
  ];
</script>

<button
  type="button"
  aria-expanded={open}
  aria-controls="site-menu"
  onclick={() => (open = !open)}
>
  {open ? 'Close menu' : 'Open menu'}
</button>

<StaggeredMenu
  id="site-menu"
  {items}
  bind:isOpen={open}
  orientation="vertical"
  staggerMs={60}
/>`,
				agentHint:
					'The cascade is pure CSS keyed off --stagger-delay; keep every href unique (it is the each-block key) and keep total settle time under ~600ms.'
			})
		]
	},
	{
		name: 'Controls & Input',
		summary: 'Form fields, selectors, menus, and compact interaction controls.',
		components: [
			component('TactileButton', '/tactilebutton', 'A native button that presses down, springs back and ripples on activation.', {
					usage: `<script lang="ts">
  import TactileButton from '#lib/components/TactileButton.svelte';

  let claps = $state(0);
</script>

<TactileButton onclick={() => claps++}>Clap</TactileButton>
<p>{claps} claps so far</p>`
				}),
			component('Combobox', '/combobox', 'A box you type in to find a choice in a long list.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/Combobox.test.ts', 'tests/combobox.spec.ts'],
				usage: `<script lang="ts">
  import Combobox from '#lib/components/Combobox.svelte';

  const countries = [
    { value: 'fr', label: 'France' },
    { value: 'de', label: 'Germany' },
    { value: 'gb', label: 'United Kingdom' }
  ];
  let country = $state<string | null>(null);
</script>

<Combobox label="Country" options={countries} bind:value={country} />`,
				agentHint: 'For a short list, use a native <select> instead. Add name to send it with a form. Add multiple, and start value as a list, to let people choose several. It shows its own label, so do not add another.'
			}),
			component('DatePicker', '/datepicker', 'A button that opens a calendar, to choose a day.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/DatePicker.test.ts', 'tests/datepickers.spec.ts'],
				usage: `<script lang="ts">
  import DatePicker from '#lib/components/DatePicker.svelte';

  let day = $state('2026-06-15');
</script>

<DatePicker bind:value={day} label="Dentist" />
<p>See you on {day}.</p>`,
				agentHint: 'Days are text, such as 2026-06-15. Set min and max to limit them, and locale for the language. If the browser one is good enough, use <input type="date"> instead.'
			}),
			component('DateRangePicker', '/daterangepicker', 'Two months side by side, to choose a first and last day.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/DateRangePicker.test.ts', 'tests/datepickers.spec.ts'],
				usage: `<script lang="ts">
  import DateRangePicker, { type DateRange } from '#lib/components/DateRangePicker.svelte';

  let stay = $state<DateRange>({ start: '2026-06-15', end: '2026-06-18' });
</script>

<DateRangePicker bind:value={stay} label="Your stay" />
<p>From {stay.start ?? '…'} to {stay.end ?? '…'}</p>`,
				agentHint: 'Days are text, such as 2026-06-15. The end is null until people choose it, so wait for both before you use them. Set min and max to limit the days, and locale for the language.'
			}),
			component('TreeView', '/treeview', 'Open branches and tick a whole list in one go.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import TreeView, { type TreeNode } from '#lib/components/TreeView.svelte';

  const nodes: TreeNode[] = [
    { id: 'src', label: 'src', children: [
      { id: 'lib', label: 'lib', children: [{ id: 'utils', label: 'utils.ts' }] },
      { id: 'app', label: 'app.html' }
    ] },
    { id: 'readme', label: 'README.md' }
  ];
  let selected = $state(new Set<string>(['utils']));
</script>

<TreeView {nodes} checkboxes bind:selected defaultExpandAll label="Project files" />`
			}),
			component('RichTextEditor', '/richtexteditor', 'Format text, add links and get cleaned HTML.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import RichTextEditor from '#lib/components/RichTextEditor.svelte';
  let html = $state('<p>Dear neighbour, please put down the <strong>trombone</strong>.</p>');
</script>

<RichTextEditor bind:value={html} placeholder="Start writing…" />`
			}),
			component('ColorPicker', '/colorpicker', 'A colour picker that stays open: drag around and watch things change.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import ColorPicker from '#lib/components/ColorPicker.svelte';
  let colour = $state('#4f7cff');
</script>

<ColorPicker bind:value={colour} label="Brand colour" />`
			}),
			component('TagInput', '/taginput', 'Type some words, and they turn into tags. It says why if one isn’t allowed.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/TagInput.test.ts', 'tests/taginput.spec.ts'],
				usage: `<script lang="ts">
  import TagInput from '#lib/components/TagInput.svelte';

  let fillings = $state(['Cheese', 'Tomato']);

  function check(filling: string) {
    if (/pineapple/i.test(filling)) return 'We’ve talked about this.';
  }
</script>

<TagInput bind:value={fillings} label="What’s in the sandwich?" placeholder="Add a filling" {check} />`,
				agentHint: 'Always give it a label. In a form, give it a name too, and read the tags on the server with data.getAll(name). check returns the reason a tag is refused, or nothing if it is fine.'
			}),
			component('RangeSlider', '/rangeslider', 'Choose a lowest and a highest number, on one line.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import RangeSlider from '#lib/components/RangeSlider.svelte';

  let coolest = $state(40);
  let hottest = $state(60);
</script>

<RangeSlider bind:low={coolest} bind:high={hottest} label="Porridge" format={(n) => n + '°'} />
<p>{coolest <= 50 && hottest >= 50 ? 'Just right.' : 'Goldilocks goes home hungry.'}</p>`
			}),
			component('Forms', '/forms', 'Reusable Svelte form field suite.', {
				source: 'src/lib/components/forms/FormField.svelte',
				docs: 'src/lib/components/forms/Forms.md',
				relatedFiles: [
					'src/lib/components/forms/TextField.svelte',
					'src/lib/components/forms/SelectField.svelte',
					'src/lib/components/forms/CheckboxField.svelte',
					'src/lib/components/forms/RadioGroup.svelte',
					'src/lib/components/forms/RangeField.svelte'
				],
				files: inComponents(
					'forms/TextField.svelte',
					'forms/types.ts',
					'forms/SelectField.svelte',
					'forms/CheckboxField.svelte'
				),
				usage: `<script lang="ts">
  import TextField from '#lib/components/forms/TextField.svelte';
  import SelectField from '#lib/components/forms/SelectField.svelte';
  import CheckboxField from '#lib/components/forms/CheckboxField.svelte';

  let email = $state('');
  let role = $state('engineer');
  let optIn = $state(false);

  const roles = [
    { value: 'engineer',  label: 'Engineer' },
    { value: 'designer',  label: 'Designer' },
    { value: 'pm',        label: 'Product manager' }
  ];
</script>

<form>
  <TextField name="email" label="Email" bind:value={email} type="email" required />
  <SelectField name="role" label="Role" bind:value={role} options={roles} />
  <CheckboxField name="optIn" label="Email me product updates" bind:checked={optIn} />
</form>`,
				agentHint: 'Copy the field components you need, or copy the whole forms folder for the full suite.'
			}),
			component('PinInput', '/pininput', 'For typing in a verification code. Some people call it an OTP input.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/PinInput.test.ts', 'tests/pininput.spec.ts'],
				usage: `<script lang="ts">
  import PinInput from '#lib/components/PinInput.svelte';

  let code = $state('');
  let error = $state('');

  function check(code: string) {
    // Ask your server here instead. A real code should never be in the page.
    error = code === '482913' ? '' : 'That isn’t the code we sent.';
  }
</script>

<PinInput bind:value={code} label="The code we sent you" {error} onComplete={check} />`,
				agentHint:
					'One real text box with squares drawn behind it. name, required, readonly and disabled go straight to it. onComplete runs each time a code is finished, so check it on the server there, and put what went wrong in error.'
			}),
			component('UploadDropzone', '/uploaddropzone', 'A box for choosing files. Drop them, paste them, or press it.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import UploadDropzone from '#lib/components/UploadDropzone.svelte';

  let files = $state<File[]>([]);
</script>

<UploadDropzone bind:files label="Your best photos" accept="image/*" maxFiles={5} maxMB={10} />
<p>You’ve chosen {files.length}.</p>`,
				agentHint: 'It chooses and checks files but never uploads them. In a form, give it a name and it submits like a native file input. Otherwise use bind:files and send them yourself, with the extra snippet for a progress bar on each row. Always check type and size again on the server.'
			}),
			component('Switch', '/switch', 'Accessible boolean toggle with three sizes.', {
				usage: `<script lang="ts">
  import Switch from '#lib/components/Switch.svelte';
  let notifications = $state(true);
</script>

<Switch bind:checked={notifications} label="Email notifications" />`
			}),
			component('Slider', '/slider', 'Choose a number by sliding a handle.', {
				themeSupport: 'dual',
				relatedFiles: [],
				usage: `<script lang="ts">
  import Slider from '#lib/components/Slider.svelte';

  let custard = $state(30);
</script>

<Slider bind:value={custard} label="How much custard?" format={(n) => n + '%'} />
<p>{custard > 70 ? 'The pudding is now an island.' : 'A sensible helping.'}</p>`,
				agentHint:
					'A real input type=range, so name, disabled, required and onchange all go straight to it. The number is always shown, written by format, and screen readers get the same words. Set --slider-colour to change its colour.'
			}),
			component('SegmentedControl', '/segmentedcontrol', 'For giving an answer: a few choices in a row, and a highlight that slides to the one you pick.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/SegmentedControl.test.ts', 'tests/segmented-control.spec.ts'],
				usage: `<script lang="ts">
  import SegmentedControl from '#lib/components/SegmentedControl.svelte';

  let scone = $state('jam');
  const options = [
    { value: 'jam', label: 'Jam first' },
    { value: 'cream', label: 'Cream first' },
    { value: 'both', label: 'Both at once' }
  ];
</script>

<SegmentedControl label="How do you do your scone?" name="scone" {options} bind:value={scone} />
<p>{scone === 'both' ? 'Nobody will speak to you.' : 'Half of Devon and Cornwall agrees.'}</p>`,
				agentHint:
					'A set of real radio buttons, so give it a name and it is sent in a form. Use it for an answer or a setting, and use Tabs to swap what is below. Add disabled to an option that cannot be picked. Set --segmented-colour and --segmented-ink together to change its colours.'
			}),
			component('FilterChips', '/filterchips', 'Chips that people press to narrow down a list. They can choose several, and clear them all at once.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/FilterChips.test.ts', 'tests/filterchips.spec.ts'],
				usage: `<script lang="ts">
  import FilterChips from '#lib/components/FilterChips.svelte';

  const shelf = [
    { name: 'A parrot who knows half a song', is: ['Alive', 'Musical'] },
    { name: 'A duck', is: ['Alive', 'Wet'] },
    { name: 'A trumpet, from the canal', is: ['Musical', 'Wet'] }
  ];

  let chosen = $state<string[]>([]);
  const found = $derived(shelf.filter((thing) => chosen.every((word) => thing.is.includes(word))));
</script>

<FilterChips label="Only show things that are" options={['Alive', 'Musical', 'Wet']} bind:selected={chosen} />

<p role="status">{found.length} of {shelf.length} things</p>
<ul>
  {#each found as thing (thing.name)}<li>{thing.name}</li>{/each}
</ul>`,
				agentHint:
					'Real check boxes, for choosing several at once above a list that changes. You do the filtering: use every() for things that must match all the chips, and some() for any of them. Give it a name to send it in a form. For only one choice use SegmentedControl, and for more than about a dozen use Combobox with multiple. Set --filter-chips-colour and --filter-chips-ink together to change the colours.'
			}),
			component('ShuffleGrid', '/shufflegrid', 'Press a button, and the cards shuffle. The ones that match glide to their new places.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/ShuffleGrid.test.ts', 'tests/shufflegrid.spec.ts'],
				usage: `<script lang="ts">
  import ShuffleGrid from '#lib/components/ShuffleGrid.svelte';

  // Each different tag becomes a button.
  const items = [
    { id: 'glove', title: 'One left glove', text: 'Found on a bench.', tags: ['Gloves'] },
    { id: 'glove-2', title: 'Another left glove', text: 'Not the same person.', tags: ['Gloves'] },
    { id: 'trombone', title: 'A trombone', text: 'Nobody has asked.', tags: ['Musical'] },
    { id: 'tortoise', title: 'A tortoise', text: 'Handed in twice.', tags: ['Alive'] }
  ];
</script>

<ShuffleGrid {items} label="Lost property" />`,
				agentHint:
					'Buttons come from the tags on each item, in the order they first appear. An item can have several tags. Give an item an image to put a photograph across the top, and an href to make its card a link. Use bind:filter to choose a tag from outside. To draw your own cards, pass a snippet called card, and keep buttons out of it if the item has an href. For only the buttons, or for choosing several at once, use FilterChips.'
			}),
			component('RatingStars', '/ratingstars', 'Stars to give a rating, or to show one.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/RatingStars.test.ts'],
				usage: `<script lang="ts">
  import RatingStars from '#lib/components/RatingStars.svelte';
  let rating = $state(0);
</script>

<RatingStars label="Rate the box" bind:value={rating} />

<!-- To show a rating, such as an average, use readonly. -->
<p>Shoe box <RatingStars label="Shoe box" value={4.3} readonly /></p>`,
				agentHint: 'Radio buttons for giving a rating, one picture for showing it (readonly, fractions allowed). Use bind:value; 0 means not rated, and a Clear button gets back to it. Size follows font-size. Colours: --rating-star-filled and --rating-star-edge.'
			}),
			component('Stepper', '/stepper', 'Step 2 of 5: shows people how far through a form they are.', {
				usage: `<script lang="ts">
  import Stepper from '#lib/components/Stepper.svelte';
  import { tick } from 'svelte';

  let step = $state(0);
  let name = $state('');
  let trouble = $state('');
  let form: HTMLFormElement;

  async function go(to: number) {
    step = to;
    await tick(); // Wait for the new step to appear, then take the keyboard to it.
    form.querySelector<HTMLElement>('input, p')?.focus();
  }
  function next(event: SubmitEvent) {
    event.preventDefault();
    go(step + 1); // After the last step, this is where you'd send the answers.
  }
</script>

<Stepper steps={['Your cat', 'What’s wrong', 'Check']} current={step} onSelect={go} label="Booking a visit" />

<form bind:this={form} onsubmit={next}>
  {#if step === 0}
    <label>What’s your cat called? <input bind:value={name} required /></label>
  {:else if step === 1}
    <label>What’s the matter? <input bind:value={trouble} required /></label>
  {:else if step === 2}
    <p tabindex="-1">{name}: {trouble}. Is that right?</p>
  {:else}
    <p tabindex="-1">Booked. Please don’t tell {name}.</p>
  {/if}
  {#if step < 3}<button>{step === 2 ? 'Book it' : 'Next'}</button>{/if}
</form>`,
				agentHint:
					'You keep one number, current, counting from 0. steps.length means all done. Pass onSelect to make finished steps pressable. It only shows the steps, so show the content of each one yourself, and move the keyboard to it when the step changes. Set --stepper-color to change its colour.'
			}),
			component('Accordion', '/accordion', 'A list of questions, and pressing one opens its answer.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/Accordion.test.ts', 'tests/accordion.spec.ts'],
				usage: `<script lang="ts">
  import Accordion from '#lib/components/Accordion.svelte';

  const questions = [
    { id: 'lonely', title: 'Is it lonely?', content: 'Not since the seagull.' },
    { id: 'lunch', title: 'What’s for lunch?', content: 'Please ask the seagull.' }
  ];
</script>

<Accordion items={questions} />`
			}),
			component('Tabs', '/tabs', 'For choosing what to read: press a name, and it swaps what is below.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/Tabs.test.ts', 'tests/tabs.spec.ts'],
				usage: `<script lang="ts">
  import Tabs from '#lib/components/Tabs.svelte';

  const tabs = [
    { id: 'dog', label: 'The dog' },
    { id: 'toddler', label: 'The toddler' },
    { id: 'crumbs', label: 'The crumbs' }
  ];
  let active = $state('dog');
</script>

<Tabs {tabs} bind:active label="Who ate the last biscuit?">
  {#snippet panel(id)}
    {#if id === 'dog'}
      <p>I was asleep. I heard the tin open.</p>
    {:else if id === 'toddler'}
      <p>It was the dog. My face always looks like this.</p>
    {:else}
      <p>We were found on the sofa, next to a warm cup of tea.</p>
    {/if}
  {/snippet}
</Tabs>`,
				agentHint:
					'Use Tabs to swap what is below, and SegmentedControl for an answer or a setting. Every panel is drawn at once and stays on the page, so if one is heavy, wrap it in {#if active === id}. Leave out a tab that nobody can open. Set --tabs-colour to change the line.'
			}),
			component('ContextMenu', '/contextmenu', 'Right-click and keyboard context menu.', {
				usage: `<script lang="ts">
  import ContextMenu from '#lib/components/ContextMenu.svelte';
  const items = [
    { id: 'edit', label: 'Edit', shortcut: '⌘E' },
    { id: 'copy', label: 'Copy', shortcut: '⌘C' },
    { type: 'divider' as const },
    { id: 'delete', label: 'Delete', danger: true, shortcut: '⌫' }
  ];
</script>

<ContextMenu {items} onSelect={(id) => console.log('selected', id)}>
  <div>Right-click me</div>
</ContextMenu>`
			}),
			component('HoldToConfirm', '/holdtoconfirm', "A button you hold down to confirm something that can't be undone.", {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/HoldToConfirm.test.ts', 'tests/hold-to-confirm.spec.ts'],
				usage: `<script lang="ts">
  import HoldToConfirm from '#lib/components/HoldToConfirm.svelte';

  let deleted = $state(false);
</script>

{#if deleted}
  <p>Your holiday photos are gone.</p>
{:else}
  <p>Delete all 214 holiday photos?</p>
  <HoldToConfirm label="Hold to delete" onConfirm={() => (deleted = true)} />
{/if}`,
				agentHint:
					'Do the work in onConfirm, and check permissions again on the server. Keep the keyboard parity and the press-again step: some people cannot hold a button down.'
			}),
			component('CopyButton', '/copybutton', 'Clipboard button with copied-state feedback.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import CopyButton from '#lib/components/CopyButton.svelte';
</script>

<CopyButton value="hello world" onCopy={(v) => console.log('copied', v)} />`
			}),
			component('KbdShortcut', '/kbdshortcut', 'A keyboard shortcut, with the right keys for a Mac or anything else.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/KbdShortcut.test.ts', 'tests/kbdshortcut.spec.ts'],
				usage: `<script lang="ts">
  import KbdShortcut from '#lib/components/KbdShortcut.svelte';
</script>

<p>Press <KbdShortcut keys="Cmd K" /> to search.</p>
<p>Press <KbdShortcut keys="G then S" /> for settings.</p>`,
				agentHint:
					'Copy KbdShortcut.svelte alone. It only draws the keys, so listen for them yourself. Cmd is ⌘ on a Mac and Ctrl elsewhere; Ctrl is always Control. It takes its colour and size from the words around it. Pass mac if the server already knows the computer, but never on a prerendered or cached page.'
			}),
			component('Tooltip', '/tooltip', 'A hint that never gets cut off, placed by the browser.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/Tooltip.test.ts', 'tests/tooltip.spec.ts'],
				usage: `<script lang="ts">
  import Tooltip from '#lib/components/Tooltip.svelte';
</script>

<Tooltip text="Save your changes">
  <button>Save</button>
</Tooltip>`,
				agentHint:
					'Copy Tooltip.svelte alone. Wrap one button, link or field. Uses popover and CSS anchor positioning; older browsers show the tip at the bottom of the screen. Set --tooltip-bg, --tooltip-fg or --tooltip-shadow on any parent to change the colours.'
			}),
			component('GestureGate', '/gesturegate', 'Frosted glass that clears when you draw a circle or a tick. For fun, not for security.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/GestureGate.test.ts', 'tests/gesture-gate.spec.ts'],
				usage: `<script lang="ts">
  import GestureGate from '#lib/components/GestureGate.svelte';
</script>

<!-- This is for fun, not security: anyone can find what's inside. -->
<GestureGate>
  <h2>You found it!</h2>
  <p>There's cake in the kitchen. Tell nobody.</p>
</GestureGate>`,
				agentHint:
					'Use it for a playful surprise. It only covers things on the screen, so never put anything private inside: check who someone is on your server instead. Keep the button, because some people cannot draw.'
			}),
			component('Wobble', '/wobble', 'Things that wobble when you scroll.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/Wobble.test.ts', 'tests/wobble.spec.ts'],
				usage: `<script lang="ts">
  import Wobble from '#lib/components/Wobble.svelte';
</script>

<!-- Scroll inside this box, and the pile leans over. -->
<div style="height: 20rem; overflow: hidden auto; padding: 0 4rem; font: 1.5rem Georgia, serif">
  <Wobble>
    {#each ['Balancing for Beginners', 'Gravity: A Complaint', 'Quiet Drumming', 'Knots I Can’t Undo', 'Please Don’t Take This One'] as title}
      <p style="margin: 0; padding: 1.5rem; border: 1px solid; text-align: center">{title}</p>
    {/each}
  </Wobble>
</div>`,
				agentHint:
					'It wobbles when the page, or any box it is in, scrolls. Wrap one thing that stands on its own, such as a stack or a card, and not a whole page of text. Leave room at the sides, or put overflow-x: clip on the parent, because the top leans out. With reduced motion it never moves.'
			})
		]
	},
	{
		name: 'Feedback & Identity',
		summary: 'Status, loading, profile, and empty-state primitives.',
		components: [
			component('CookieBanner', '/cookiebanner', 'Asks before using cookies, and remembers the answer.', {
				relatedFiles: ['src/lib/components/CookieBanner.test.ts', 'tests/cookiebanner.spec.ts'],
				usage: `<script lang="ts">
  import CookieBanner from '#lib/components/CookieBanner.svelte';

  let analytics = $state(false);
</script>

<!-- The choice is saved in the browser under this name. Start analytics only if they said yes. -->
<CookieBanner storageKey="my-site-cookies" onchoose={(choice) => (analytics = choice.analytics)} />
<p>Analytics: {analytics ? 'on' : 'off'}</p>`
			}),
			component('NotificationCentre', '/notificationcentre', 'Open the bell to read or dismiss new messages.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import NotificationCentre from '#lib/components/NotificationCentre.svelte';

  const notifications = [
    { id: '1', title: 'Dad', body: 'The kettle’s on.', timestamp: '2026-06-06T09:30:00Z', read: false },
    { id: '2', title: 'Mum', body: 'Where’s the toolbox key?', timestamp: '2026-06-05T18:00:00Z', read: true }
  ];
</script>

<NotificationCentre {notifications} />`
			}),
			component('ToastNotification', '/toastnotification', 'Small messages in the corner, such as “Saved”.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import ToastNotification, { toast } from '#lib/components/ToastNotification.svelte';
</script>

<ToastNotification />

<button onclick={() => toast('Saved', { kind: 'success' })}>Save</button>
<button onclick={() => toast('Letter deleted', { action: { label: 'Undo', onclick: () => toast('It’s back') } })}>
  Delete
</button>`
			}),
			component('AlertBanner', '/alertbanner', 'Inline status banner for common tones.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import AlertBanner from '#lib/components/AlertBanner.svelte';
  let shown = $state(true);
</script>

{#if shown}
  <AlertBanner
    variant="success"
    title="Saved"
    message="Your changes are live."
    dismissable
    onDismiss={() => (shown = false)}
  />
{/if}`
			}),
			component('EmptyState', '/emptystate', 'What to show when there’s nothing to show.', {
				relatedFiles: ['src/lib/components/EmptyState.test.ts', 'tests/emptystate.spec.ts'],
				usage: `<script lang="ts">
  import EmptyState from '#lib/components/EmptyState.svelte';
</script>

<EmptyState title="No letters">
  {#snippet icon()}
    <svg viewBox="0 0 48 48" width="56" fill="none" stroke="currentColor">
      <rect x="5" y="11" width="38" height="27" />
      <path d="M5 11l19 15 19-15" />
    </svg>
  {/snippet}
  No bills either, so it isn’t all bad.
  {#snippet action()}<button>Write to somebody</button>{/snippet}
</EmptyState>`
			}),
			component('SkeletonLoader', '/skeletonloader', 'Placeholder primitives for loading content.', {
				usage: `<script lang="ts">
  import SkeletonLoader from '#lib/components/SkeletonLoader.svelte';
</script>

<div aria-busy="true">
  <SkeletonLoader shape="circle" width="48px" height="48px" />
  <SkeletonLoader width="60%" />
  <SkeletonLoader shape="rect" height="160px" />
</div>`
			}),
			component('ProgressRing', '/progressring', 'Circular determinate and indeterminate progress.', {
				usage: `<script lang="ts">
  import ProgressRing from '#lib/components/ProgressRing.svelte';
</script>

<ProgressRing value={75} ariaLabel="Upload progress">
  {#snippet label()}<strong>75%</strong>{/snippet}
</ProgressRing>`
			}),
			component('ProgressBar', '/progressbar', 'A bar that fills up as something gets done, or drifts until you know how far it’s got.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/ProgressBar.test.ts', 'tests/progressbar.spec.ts'],
				usage: `<script lang="ts">
  import ProgressBar from '#lib/components/ProgressBar.svelte';

  let pieces = $state(3);
</script>

<ProgressBar label="Flat-pack wardrobe" value={pieces} max={12} format={(done, all) => \`\${done} of \${all} pieces\`} />

<button onclick={() => pieces++}>Add a piece</button>`
			}),
			component('Spinner', '/spinner', 'Three juggled balls, to keep somebody company while they wait.', {
				usage: `<script lang="ts">
  import Spinner from '#lib/components/Spinner.svelte';
</script>

<!-- The words are already there, so the spinner has nothing to add. -->
<!-- aria-disabled, as a disabled button would drop the keyboard. -->
<button type="button" aria-disabled="true"><Spinner label="" /> Submitting…</button>

<p style="font-size: 3rem; color: #a87b2d">
  <Spinner label="Fetching your socks" />
</p>`
			}),
			component('BadgePill', '/badgepill', 'Status pills, tags, and dismissible chips.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import BadgePill from '#lib/components/BadgePill.svelte';
</script>

<BadgePill label="Active" tone="success" dot />
<BadgePill label="Frontend" tone="info" dismissible />`
			}),
			component('Avatar', '/avatar', 'User image with initials and status fallback.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import Avatar from '#lib/components/Avatar.svelte';
</script>

<!-- Shows initials. Add src="..." with any picture to show a photo instead. -->
<Avatar name="Ana Silva" size="md" status="online" />
<Avatar name="Ben Carter" size="lg" />`
			}),
			component('AvatarStack', '/avatarstack', 'Overlapping avatars with overflow handling.', {
				usage: `<script lang="ts">
  import AvatarStack from '#lib/components/AvatarStack.svelte';

  // Shows initials. Give anyone a src: '...' with any picture to show a photo.
  const team = [
    { name: 'Ana Silva' },
    { name: 'Ben Carter' },
    { name: 'Chloe Nakamura' },
    { name: 'Dev Patel' },
    { name: 'Emma Osei' }
  ];
</script>

<AvatarStack people={team} max={3} size={36} />`
			}),
			component('Card', '/card', 'A box for a picture, a heading and some words. If the heading is a link, you can press the whole card.', {
				screenshotFile: 'CardShot.webp',
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/Card.test.ts', 'tests/card.spec.ts'],
				usage: `<script lang="ts">
  import Card from '#lib/components/Card.svelte';
</script>

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 1rem">
  <Card>
    <h3><a href="/tortoise">Lost: one tortoise</a></h3>
    <p>Last seen on Tuesday, going fast.</p>
    {#snippet buttons()}
      <button>I’ve seen it</button>
    {/snippet}
  </Card>

  <Card>
    <h3>Piano, free</h3>
    <p>You carry.</p>
  </Card>
</div>`,
				agentHint: 'Write the heading yourself, at whatever level suits the page. Put the link inside the heading, not round the card, and the whole card can be pressed. No link, no hand pointer. There is no href, title or class prop. For a plain box with nothing to press, use a div and six lines of CSS instead.'
			}),
			component('StatCard', '/statcard', 'A number, how it changed, and whether that is good news.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import StatCard from '#lib/components/StatCard.svelte';
</script>

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); gap: 1rem">
  <StatCard title="Biscuits in the tin" value={4} delta="-80%" deltaLabel="since Monday" />
  <!-- For some things, down is the good news. -->
  <StatCard title="Crumbs on the sofa" value={1204} delta="-12%" deltaLabel="since Monday" good="down" />
</div>`
			})
		]
	},
	{
		name: 'Text, Time & Content Motion',
		summary: 'Animated copy, counters, time displays, and content rhythm.',
		components: [
			component('Typewriter', '/typewriter', 'Types a phrase, rubs it out, then types the next.', {
				relatedFiles: ['src/lib/components/Typewriter.test.ts', 'src/lib/components/Typewriter.behaviour.test.ts', 'tests/typewriter.spec.ts'],
				usage: `<script lang="ts">
  import Typewriter from '#lib/components/Typewriter.svelte';
</script>

<h1>Today I will <Typewriter phrases={['answer every email.', 'tidy my desk.', 'go to the beach.']} /></h1>`,
				agentHint:
					'Put the phrase that matters most last, because that is where it stops. Keep phrases short, and only set loop for decoration.'
			}),
			component('ShinyText', '/shinytext', 'A streak of colour slides across your words, and leaves with a twinkle.', {
				screenshotFile: 'ShinyTextShot.webp',
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/ShinyText.test.ts', 'tests/shinytext.spec.ts'],
				usage: `<script lang="ts">
  import ShinyText from '#lib/components/ShinyText.svelte';
</script>

<h1><ShinyText text="Freshly polished" /></h1>`,
				agentHint: 'CSS only. The words take their font, size and colour from whatever they are inside. Set --shine on a wrapper to a few colours with commas between them, such as gold, white, gold, and --star for the twinkle. Use it once or twice on a page, not everywhere.'
			}),
			component('AnimatedText', '/animated-text', 'A phrase on a curve, with another one hiding behind it. Point at it, and they swap.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/AnimatedText.test.ts', 'tests/animatedtext.spec.ts'],
				usage: `<script lang="ts">
  import AnimatedText from '#lib/components/AnimatedText.svelte';
</script>

<AnimatedText text="Nobody touched the cake" swapText="It was like that already" />`,
				agentHint: 'CSS does the swapping. The colour and font come from whatever it is inside, and the words scale to its width. path is the d="…" of any SVG path, and viewBox is the drawing it came from. It is a button, so do not put it inside a link or another button. For words or pictures that travel along a line, use PathMarquee.'
			}),
			component('WaveText', '/wavetext', 'Words that sit on a wave. Point at them, and the wave moves.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/WaveText.test.ts', 'tests/wavetext.spec.ts'],
				usage: `<script lang="ts">
  import WaveText from '#lib/components/WaveText.svelte';
</script>

<h1 style="font-size: 4rem">
  <WaveText text="Making waves" />
</h1>`,
				agentHint: 'CSS does all the moving. The colour, font and size come from whatever it is inside. height and length are measured in letters. If you set playing, give people a button to stop it. Do not use it for Arabic or other joined-up scripts, because it splits the letters.'
			}),
			component('WordDrop', '/worddrop', 'A headline whose words drop into place, one after another.', {
				screenshotFile: 'WordDropShot.webp',
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/WordDrop.test.ts', 'tests/worddrop.spec.ts'],
				usage: `<script lang="ts">
  import WordDrop from '#lib/components/WordDrop.svelte';
</script>

<h1 style="font-size: 4rem">
  <WordDrop text="Mind the step" />
</h1>`,
				agentHint: 'Put it inside a real heading. The colour, font and size come from that. It plays once; to play it again, wrap it in a {#key} block. Do not use letters for Arabic or other joined-up scripts.'
			}),
			component('ScrambledText', '/scrambledtext', 'A secret message that works itself out, letter by letter.', {
				screenshotFile: 'ScrambledTextShot.webp',
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/ScrambledText.test.ts', 'tests/scrambledtext.spec.ts'],
				usage: `<script lang="ts">
  import ScrambledText from '#lib/components/ScrambledText.svelte';
</script>

<h1><ScrambledText text="The biscuits are behind the flour" /></h1>`,
				agentHint: 'It starts when someone scrolls to it, and pressing it plays it again. It is a button, so do not put it inside a link or another button. To play it when something else happens, wrap it in a key block. Set --scrambled on a wrapper for the colour of letters that are not right yet.'
			}),
			component('TrueFocus', '/truefocus', 'A phrase that comes into focus one word at a time.', {
				relatedFiles: ['src/lib/components/TrueFocus.test.ts', 'tests/true-focus.spec.ts'],
				usage: `<script lang="ts">
  import TrueFocus from '#lib/components/TrueFocus.svelte';
</script>

<h1><TrueFocus text="Look a little closer" color="#e11d48" /></h1>`,
				agentHint:
					'Use it for one short phrase, such as a heading. Only set loop for decoration, because words that never stop moving are hard to read past.'
			}),
			component('Tiptoe', '/tiptoe', 'Letters that stand on tiptoe to see your pointer. Press one to send out a wave.', {
				relatedFiles: ['src/lib/components/Tiptoe.test.ts', 'tests/tiptoe.spec.ts'],
				usage: `<script lang="ts">
  import Tiptoe from '#lib/components/Tiptoe.svelte';
</script>

<h1 style="font-size: 4rem">
  <Tiptoe text="Who's there?" color="#ea580c" />
</h1>`,
				agentHint: 'It suits a heading or one short line. Leave room above it, as letters grow upwards over whatever is there. It works in any font and takes its size and weight from the text around it.'
			}),
			component('HeavyWords', '/heavywords', 'Words that get bold and heavy when you point at them, until the line sags.', {
				relatedFiles: ['src/lib/components/HeavyWords.test.ts', 'tests/heavywords.spec.ts'],
				usage: `<script lang="ts">
  import HeavyWords from '#lib/components/HeavyWords.svelte';
</script>

<h1 style="font-size: 4rem">
  <HeavyWords text="A light lunch" />
</h1>`,
				agentHint: 'It suits a heading or one short line. It takes its size, colour and font from the text around it. Turning bold smoothly needs a variable font that covers weights 400 to 700; in any other font the letters turn bold all at once, and still sag.'
			}),
			component('GlitchText', '/glitchtext', 'Words that jump like a worn-out video tape.', {
				relatedFiles: ['src/lib/components/GlitchText.test.ts', 'tests/glitch-text.spec.ts'],
				usage: `<script lang="ts">
  import GlitchText from '#lib/components/GlitchText.svelte';
</script>

<h1><GlitchText text="Please stand by" /></h1>
<button type="button"><GlitchText text="Rewind" strength="0.1em" /></button>`,
				agentHint:
					'Use it for a few words, such as a heading or a button label. Put it inside the link or button, and pointing at that or tabbing to it sets it off. Only set loop for decoration.'
			}),
			component('SplitFlap', '/splitflap', 'A station departures board. Letters flip round when the words change.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/SplitFlap.test.ts', 'tests/splitflap.spec.ts'],
				usage: `<script lang="ts">
  import SplitFlap from '#lib/components/SplitFlap.svelte';
  let city = $state('PARIS');
</script>

<p style="font-size: 3rem">
  <SplitFlap value={city.padEnd(8)} />
</p>
<button type="button" onclick={() => (city = city === 'PARIS' ? 'NEW YORK' : 'PARIS')}>Change city</button>`,
				agentHint: 'Change value to make it flip. Use padEnd so the board stays the same width. Set the size with font-size, and the colours with --flap-color and --flap-text. For news people must hear, add your own role="status" outside it, and never around a clock.'
			}),
			component('TickerTape', '/tickertape', 'Prices, scores or news that roll past, and light up when they change.', {
				screenshotFile: 'TickerTapeShot.webp',
				relatedFiles: ['src/lib/components/TickerTape.test.ts', 'tests/tickertape.spec.ts'],
				usage: `<script lang="ts">
  import TickerTape from '#lib/components/TickerTape.svelte';

  let biscuits = $state(12);

  const prices = $derived([
    { label: 'Biscuits', value: biscuits + ' left', change: biscuits * 5 - 100 },
    { label: 'Odd socks', value: 14, change: 56 },
    { label: 'Tea', value: 'going cold', change: -31 }
  ]);
</script>

<TickerTape items={prices} label="Kitchen prices" />
<button onclick={() => biscuits--}>Eat a biscuit</button>`,
				agentHint: 'Change an item and its value lights up, so feed it live data if there is any. The board is dark on purpose, in both themes. change is a percentage: above 0 is green, below 0 is red. For logos, quotes or anything that is not a label and a value, use Marquee.'
			}),
			component('Marquee', '/marquee', 'A row of logos, photos or quotes that never ends. Let people pull it along, if you like.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/Marquee.test.ts', 'tests/marquee-drag.spec.ts', 'src/routes/marquee/+page.server.ts'],
				usage: `<script>
  import Marquee from '#lib/components/Marquee.svelte';
</script>

<Marquee label="Partner studios">
  <strong>Northstar</strong>
  <strong>Open Field</strong>
  <strong>Monograph</strong>
</Marquee>`,
				agentHint: 'Copy Marquee.svelte. Add draggable to let people pull or fling it. Use presentational children without element IDs; the component makes visual copies to keep the loop seamless. Only the demo page uses loadTestimonialsWithSource; copying the component does not require the loader.'
			}),
			component('PathMarquee', '/pathmarquee', 'Pictures or words that travel along any line you draw.', {
				themeSupport: 'dual',
				usage: `<script>
  import PathMarquee from '#lib/components/PathMarquee.svelte';

  const words = ['Up', 'over', 'and', 'down', 'again'];
</script>

<PathMarquee items={words} path="M -60 150 Q 80 0 200 150 T 460 150 T 720 150" viewBox="0 0 600 300">
  {#snippet children(word)}
    <strong style="font-size: 32px">{word}</strong>
  {/snippet}
</PathMarquee>`,
				agentHint: 'Copy PathMarquee.svelte. path is the d="…" of any SVG path and viewBox is the drawing it came from; everything scales to fit. Start and end an open line outside the viewBox so items arrive and leave out of sight. Choose Marquee for a straight row, or AnimatedText for one phrase that sits still on a curve.'
			}),
			component('CodeBlock', '/codeblock', 'Colour code and copy it without line numbers or prompts.', {
				themeSupport: 'dual',
				relatedFiles: [
					'src/lib/components/tokenize.ts',
					'src/lib/components/CodeBlock.test.ts',
					'src/lib/components/CodeBlockTestHarness.test.svelte'
				],
				files: inComponents('tokenize.ts'),
				usage: `<script lang="ts">
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  const code = 'function add(a: number, b: number) { return a + b; }';
</script>

<CodeBlock {code} language="ts" variant="lined" theme="dark" />`,
				agentHint:
					'Put tokenize.ts beside CodeBlock.svelte. This tokenizer supplies syntax colours without extra packages.'
			}),
			component('Countdown', '/countdown', 'A flip clock that counts down to something worth waiting for.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/Countdown.test.ts', 'tests/countdown.spec.ts'],
				usage: `<script lang="ts">
  import Countdown from '#lib/components/Countdown.svelte';

  let ready = $state(Date.now() + 10_000); // 10 seconds from now
</script>

<Countdown to={ready} units={['seconds']}>
  <p>Ding! Your toast is ready.</p>
</Countdown>
<button onclick={() => (ready = Date.now() + 10_000)}>More toast</button>`,
				agentHint: 'Put what happens next inside it, and use ondone to run code. For a date, include the time, as in 2030-01-01T00:00, or it means midnight in London rather than where the visitor is. Leave out units nobody needs: the biggest one left holds the rest. Do not trust it for anything that must be enforced, such as when a sale ends: check that on the server.'
			}),
			component('CountUp', '/countup', 'A number that counts up when you scroll to it.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/CountUp.test.ts', 'tests/countup.spec.ts'],
				usage: `<script lang="ts">
  import CountUp from '#lib/components/CountUp.svelte';
  let saved = $state(120);
</script>

<p style="font-size: 3rem">
  <CountUp value={saved} format={{ style: 'currency', currency: 'GBP' }} />
</p>
<button type="button" onclick={() => (saved += 50)}>Save £50</button>`,
				agentHint: 'Put the final number in value. Use format for currencies, percentages and decimals, rather than adding signs by hand, so they stay next to the digits while it counts. Change value to make it count again. Do not use it as a timer.'
			}),
			component('Timeline', '/timeline', 'A story told in order, with a line that draws itself as you scroll.', {
				relatedFiles: ['src/lib/components/Timeline.test.ts', 'tests/timeline.spec.ts'],
				usage: `<script lang="ts">
  import Timeline from '#lib/components/Timeline.svelte';

  // The icon can be a number, or one or two letters. Here it's how many goats we have.
  const goat = [
    { when: 'Monday', icon: '0', title: 'We do not want a goat', text: 'Everyone agrees.' },
    { when: 'Tuesday', icon: '0', title: 'We go to look at a goat', text: 'Only to look.' },
    { when: 'Ten minutes later', icon: '1', title: 'We have a goat' },
    { when: 'Tomorrow', icon: '1', title: 'We write down the rules', done: false }
  ];
</script>

<Timeline items={goat} />`,
				agentHint: 'Put items in the order they happened. Dates are only text, so write them the way people say them. Set done to false for things still to come. Set --timeline-color on a wrapper to change the line.'
			})
		]
	},
	{
		name: 'Cards & Layout',
		summary: 'Composed surfaces, showcases, and reusable content layouts.',
		components: [
			component('Kanban', '/kanban', 'A board of cards you can move by mouse, thumb or keyboard.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import Kanban, { type KanbanColumn } from '#lib/components/Kanban.svelte';

  let week = $state<KanbanColumn<{ id: string; title: string }>[]>([
    {
      id: 'to-burn',
      title: 'To burn',
      cards: [
        { id: 'toast', title: 'Toast for forty' },
        { id: 'bonfire', title: 'The village bonfire' }
      ]
    },
    { id: 'burning', title: 'Burning', limit: 2, cards: [{ id: 'roof', title: 'A roof, by accident' }] },
    { id: 'burnt', title: 'Burnt', cards: [] }
  ]);
</script>

<Kanban bind:columns={week} label="A dragon’s week">
  {#snippet card(item)}{item.title}{/snippet}
</Kanban>`
			}),
			component('CardStack', '/cardstack', 'A hand of photo prints you can peek at and pick up.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import CardStack from '#lib/components/CardStack.svelte';

  // The component is one file and needs nothing else: each print is an image URL,
  // a plain-text title and a short caption. Any picture will do.
  const cards = [
    { image: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600', title: 'Mountain Vista', content: 'The air is crisp and the horizon endless.' },
    { image: 'https://images.unsplash.com/photo-1505142468610-359e7d316be0?w=600', title: 'Ocean Waves', content: 'A slow afternoon by the shore.' },
    { image: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=600', title: 'Forest Path', content: 'Sunlight filters through an emerald canopy.' }
  ];
</script>

<CardStack {cards} />`,
				relatedFiles: ['src/routes/cardstack/+page.svelte', 'src/lib/components/CardStack.test.ts'],
				agentHint: 'Copy the component by itself. Pass an array of photos with plain-text titles and captions. Keyboard users can browse with the arrow keys.'
			}),
			component(
				'CardStackMotionFlip',
				'/cardstackmotionflip',
				'A deck of cards. Drag the top one away, and it goes to the back.',
				{
					screenshotFile: 'CardStackMotionFlipShot.webp',
					themeSupport: 'dual',
					relatedFiles: ['src/lib/components/CardStackMotionFlip.test.ts', 'tests/cardstackmotionflip.spec.ts'],
					usage: `<script lang="ts">
  import CardStackMotionFlip from '#lib/components/CardStackMotionFlip.svelte';

  // Swap in your own pictures. Only the titles are needed.
  const picture = (id: string) => \`https://images.unsplash.com/photo-\${id}?w=800\`;
  const cards = [
    { title: 'Mountains', content: 'Bring a coat.', image: picture('1506905925346-21bda4d32df4') },
    { title: 'Beach', content: 'Bring a towel.', image: picture('1505142468610-359e7d316be0') },
    { title: 'Forest', content: 'Bring a map.', image: picture('1441974231531-c6227db76b6e') }
  ];
</script>

<CardStackMotionFlip {cards} label="Where to go" />`,
					agentHint:
						'Give every card a title. Pictures are cropped to 3:4, and 800px wide is plenty. A card is up to 20rem wide, and fills a narrow phone. To change that, change --width in the styles. Dragging either way sends the top card to the back, and Previous brings it out again.'
				}
			),
			component('MasonryGrid', '/masonrygrid', 'Pure CSS multi-column masonry layout.', {
					usage: `<script lang="ts">
  import MasonryGrid from '#lib/components/MasonryGrid.svelte';

  const heights = [140, 220, 180, 260, 120, 200];
</script>

<MasonryGrid columns={3} gap="1rem">
  {#each heights as height, index}
    <div class="item" style:height="{height}px">Item {index + 1}</div>
  {/each}
</MasonryGrid>

<style>
  .item { padding: 1rem; border-radius: 12px; background: lightsteelblue; color: black; }
</style>`
				}),
				component('BentoGrid', '/bentogrid', 'Responsive grid system for modern layouts.', {
				usage: `<script lang="ts">
  import BentoGrid from '#lib/components/BentoGrid.svelte';
  import type { BentoItem } from '#lib/components/BentoGrid.svelte';

  const items: BentoItem[] = [
    { id: 1, title: 'My week, by the numbers', description: 'It started well.', colSpan: 2, rowSpan: 2 },
    { id: 2, title: '3 plants watered', description: 'One was plastic.' },
    { id: 3, title: '1 run', description: 'It was for the bus.' },
    { id: 4, title: '14 biscuits', description: 'I said two.', colSpan: 3 }
  ];
</script>

<BentoGrid {items} cols={3} gap={16} />`
			}),
			component('Divider', '/divider', 'Section separator with optional label and orientation.', {
				usage: `<script lang="ts">
  import Divider from '#lib/components/Divider.svelte';
</script>

<Divider />
<Divider label="OR" />
<Divider thickness="thick" lineStyle="dashed" colour="#146ef5" />`
			}),
			component('ExpandingCard', '/expandingcard', 'A card that unfolds to tell you more.', {
				themeSupport: 'dual',
				relatedFiles: [
					'src/lib/server/expandingCards.ts',
					'src/routes/expandingcard/+page.server.ts',
					'src/lib/components/ExpandingCard.test.ts',
					'tests/expanding-card.spec.ts'
				],
				usage: `<script lang="ts">
  import ExpandingCard from '#lib/components/ExpandingCard.svelte';
</script>

<!-- Any picture will do. -->
<ExpandingCard
  imageSrc="https://picsum.photos/seed/expand/600/400"
  heading="Field notes"
  compactText="Three days on the coast"
  expandedText="We set off in the rain and came home sunburnt. The best part was the last morning, when the fog lifted and we could see all the way to the lighthouse."
  bgColor="#fbf7ee"
/>`,
				agentHint:
					'Built on the details element, so keep it: it gives keyboard and screen reader support for free. The card opens sideways when its own container is at least 38rem wide, and downwards otherwise. With reduced motion it opens without the animation. bgColor is any CSS colour.'
			}),
			component('ScratchToReveal', '/scratchtoreveal', 'A scratch card. Rub off the coating to see what is underneath.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/ScratchToReveal.test.ts', 'tests/scratch-to-reveal.spec.ts'],
				usage: `<script lang="ts">
  import ScratchToReveal from '#lib/components/ScratchToReveal.svelte';
</script>

<!-- This is for fun, not security: anyone can find what's underneath. -->
<ScratchToReveal label="Scratch for your fortune">
  <h2>A biscuit is coming.</h2>
  <p>Be ready.</p>
</ScratchToReveal>`,
				agentHint:
					'Use it for a playful surprise. It only covers things on the screen, so never put a real prize or code inside: choose it on your server and send it once it has been won. Keep the button, because some people cannot scratch.'
			}),
			component('DotMatrixReveal', '/dotmatrixreveal', 'A second picture hiding behind the first, which comes through in a spread of dots.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/DotMatrixReveal.test.ts'],
				usage: `<script lang="ts">
  import DotMatrixReveal from '#lib/components/DotMatrixReveal.svelte';
</script>

<!-- Any two pictures of the same shape will do. -->
<DotMatrixReveal
  src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&h=500&fit=crop"
  alt="A portrait"
  revealSrc="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&h=500&fit=crop&flip=h"
  revealAlt="The same portrait, mirrored"
/>`,
				agentHint:
					'Give each picture its own description. A mouse previews the second picture by pointing; a press keeps it. Set --dot-matrix-size and --dot-matrix-duration on a parent to change the dots. It is not a scroll effect: use ScrollReveal for that.'
			}),
			component('Cardwall', '/cardwall', 'Perspective billboard wall with drifting cards.', {
				source: 'src/lib/components/Cardwall/Cardwall.svelte',
				relatedFiles: [
					'src/lib/components/Cardwall/CardwallTile.svelte',
					'src/lib/components/Cardwall/types.ts'
				],
				files: inComponents('Cardwall/CardwallTile.svelte', 'Cardwall/types.ts'),
				usage: `<script lang="ts">
  import Cardwall from '#lib/components/Cardwall/Cardwall.svelte';
</script>

<Cardwall density="default" tilesPerRow={8} />`,}),
			component(
				'InteractiveCards',
				'/interactivecards',
				'Scroll through a fan of pictures and open your favourite.',
				{
					screenshotFile: 'InteractiveCardsShot.webp',
					themeSupport: 'dual',
					source: 'src/lib/components/InteractiveCards.svelte',
					usage: `<script lang="ts">
  import InteractiveCards from '#lib/components/InteractiveCards.svelte';

  // Add image: '/your-photo.jpg' to each one. Until then it shows a coloured tile.
  const projects = [
    { title: 'The Oven Was On', accent: '#94422e' },
    { title: 'Last Ferry, Wrong Island', accent: '#1f5c70' },
    { title: 'An Apple with an Alibi', accent: '#5a3d4a' },
    { title: 'The Bus Was Due at Four', accent: '#355570' },
    { title: 'I Only Bought One Fern', accent: '#365542' }
  ];
</script>

<InteractiveCards {projects} />`,
					agentHint:
						'Keep the sticky gallery outside scrolling containers. Pass projects, each with a title and an image URL of your own.'
				}
			),
			component('LiquidGlassCard', '/liquidglasscard', 'A card that refracts the background beneath it using SVG displacement mapping and follows the cursor.', {
					usage: `<script lang="ts">
  import LiquidGlassCard from '#lib/components/LiquidGlassCard.svelte';
</script>

<!-- Glass needs something colourful behind it. -->
<div class="scene">
  <LiquidGlassCard>
    <div class="content">Liquid glass</div>
  </LiquidGlassCard>
</div>

<style>
  .scene { padding: 4rem; background: linear-gradient(135deg, #ff6b6b, #7c3aed, #06b6d4); }
  .content { padding: 3rem; color: white; font-size: 1.5rem; }
</style>`
				}),
				component('MagicCard', '/magiccard', 'Cards that catch the light as your pointer passes.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/MagicCard.test.ts', 'tests/magiccard.spec.ts'],
				usage: `<script lang="ts">
  import MagicCard from '#lib/components/MagicCard.svelte';
</script>

<div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem">
  <MagicCard><h3>Duck</h3>It heard what you said.</MagicCard>
  <MagicCard><h3>Goose</h3>It started it.</MagicCard>
  <MagicCard><h3>Swan</h3>It knows a lawyer.</MagicCard>
</div>`,
				agentHint:
					'The light follows the pointer, and whatever has keyboard focus. Put cards close together and they light up together, with no wrapper. Set color and size to change the light, and --magic-card-surface to change the card behind it. Keep the words readable without the light.'
			}),
			component('MorphingDialog', '/morphingdialog', 'Click something and it grows into a dialog, then shrinks back when you close it.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/MorphingDialog.test.ts', 'tests/morphingdialog.spec.ts'],
				usage: `<script lang="ts">
  import MorphingDialog from '#lib/components/MorphingDialog.svelte';
</script>

<MorphingDialog label="A goose">
  {#snippet trigger(props)}
    <button type="button" {...props}>Knock on the door</button>
  {/snippet}

  <h2>A goose</h2>
  <p>It pays its rent on time. Nobody asks how.</p>
</MorphingDialog>`,
				agentHint: 'Spread the trigger props onto a real button, and set --dialog-width to change the width. For a row of cards that people can flick through and open, copy "A Row of Cards That Open" from the guide.'
			}),
			component('DragGallery', '/draggallery', 'A strip of negatives. Drag it under the magnifying glass, and each one turns into a photo.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/DragGallery.test.ts', 'tests/draggallery.spec.ts'],
				usage: `<script lang="ts">
  import DragGallery from '#lib/components/DragGallery.svelte';

  // Swap in your own photos. The component makes the negatives.
  const picture = (id: string) => \`https://images.unsplash.com/photo-\${id}?w=1000&h=667&fit=crop\`;
  const photos = [
    { src: picture('1506905925346-21bda4d32df4'), alt: 'Snowy mountains above the clouds', text: 'The view. We were meant to be at the beach.' },
    { src: picture('1505142468610-359e7d316be0'), alt: 'Waves on a beach', text: 'The beach. We were meant to be at the airport.' },
    { src: picture('1441974231531-c6227db76b6e'), alt: 'Sunlight in a forest', text: 'The short cut.' },
    { src: picture('1476514525535-07fb3b4ae5f1'), alt: 'A boat on a mountain lake', text: 'The other short cut.' }
  ];
</script>

<DragGallery {photos} label="Holiday negatives" />`,
				agentHint:
					'Give it ordinary photos, not negatives, and an alt for each one. text goes under the large print, and is optional. Use bind:index to know which frame is under the glass, or to move the film yourself. To change the size of the film, change --tall in the styles. Six or more photos look best.'
			}),
			component('FanDeckCarousel', '/fandeckcarousel', 'A hand of cards. Swing it round, and the one at the top comes up to meet you.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/FanDeckCarousel.test.ts', 'tests/fandeck.spec.ts'],
				usage: `<script lang="ts">
  import FanDeckCarousel from '#lib/components/FanDeckCarousel.svelte';

  const fortunes = [
    { title: 'The Kettle', text: 'Something will soon come to the boil.' },
    { title: 'The Umbrella', text: 'You will be parted, on a train.' },
    { title: 'The Key', text: 'It is in the other coat.' },
    { title: 'The Biscuit', text: 'You will meet a full packet. It will not stay full.' },
    { title: 'The Moon', text: 'Go to bed.' }
  ];
</script>

<FanDeckCarousel cards={fortunes} index={2} label="Fortunes" />`,
				agentHint:
					'Five to nine cards look best, with a few words on each. To draw on them, pass a picture snippet, which gets the card. corner changes what is printed in the corners. Use bind:index to know which card is up, or to swing the hand yourself. The colours and the width are at the top of the styles. For a row of cards that never ends, use InfiniteCardSlider.'
			}),
			component('MomentumSlider', '/momentumslider', 'A row of pictures with some weight to it. Push it, and it glides to a stop with one in the middle.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/MomentumSlider.test.ts', 'tests/momentumslider.spec.ts'],
				usage: `<script lang="ts">
  import MomentumSlider from '#lib/components/MomentumSlider.svelte';

  // Swap in your own pictures.
  const picture = (id: string) => \`https://images.unsplash.com/photo-\${id}?w=600&h=750&fit=crop\`;
  const photos = [
    { src: picture('1506905925346-21bda4d32df4'), alt: 'Snowy mountains above the clouds', title: 'Monday', text: 'Climbed it.' },
    { src: picture('1505142468610-359e7d316be0'), alt: 'Waves on a beach', title: 'Tuesday', text: 'Regretted climbing it.' },
    { src: picture('1441974231531-c6227db76b6e'), alt: 'Sunlight in a forest', title: 'Wednesday', text: 'Got lost.' },
    { src: picture('1476514525535-07fb3b4ae5f1'), alt: 'A boat on a mountain lake', title: 'Thursday', text: 'Still lost, but now in a boat.' }
  ];
</script>

<MomentumSlider {photos} label="My holiday" />`,
				agentHint:
					'Give every picture an alt. title and text go underneath, and are optional. Use bind:index to know which picture is in the middle, or to move the row yourself. Pictures are cropped to 4 by 5. To change their width, change --width in the styles. For a row that never ends, use InfiniteCardSlider.'
			}),
			component('InfiniteCardSlider', '/infinitecardslider', 'A row of cards that never ends. Drag it, swipe it, or press a card at the side.', {
				screenshotFile: 'InfiniteCardSliderShot.webp',
				relatedFiles: ['src/lib/components/InfiniteCardSlider.test.ts', 'tests/infinitecardslider.spec.ts'],
				usage: `<script lang="ts">
  import InfiniteCardSlider from '#lib/components/InfiniteCardSlider.svelte';

  const songs = [
    { title: 'Lukewarm Tea', artist: 'The Kettles', color: '#8c2f39' },
    { title: 'Bin Day', artist: 'Recycled Hearts', color: '#2f6f5e' },
    { title: 'Who Moved My Chair', artist: 'Dad and the Dads', color: '#3d5a80' },
    { title: 'Left On Read', artist: 'Two Blue Ticks', color: '#10151f' },
    { title: 'Drizzle (Extended Mix)', artist: 'DJ Umbrella', color: '#7a5a16' }
  ];
</script>

<InfiniteCardSlider items={songs} label="Records">
  {#snippet children(song)}
    <div class="record" style:background={song.color}>
      <h2>{song.title}</h2>
      <p>{song.artist}</p>
    </div>
  {/snippet}
</InfiniteCardSlider>

<style>
  .record {
    min-height: 14rem;
    padding: 1.5rem;
    border-radius: 1rem;
    color: white;
  }
</style>`,
				agentHint: 'You draw each card in the children snippet, so give it a background and some padding. Set --card-width on a wrapper to change the width, and --card-tilt: 0deg to keep the cards straight. Links and buttons on cards work. Five or more cards look best. Add fan to hold them like playing cards, and keep their backgrounds solid. For pictures in 3D, use PhotoRing.'
			})
		]
	},
	{
		name: 'Motion Primitives',
		summary: 'Composable motion wrappers and pointer-driven effects.',
		components: [
			component('ShineBorder', '/shineborder', 'A light that travels round the edge of anything you wrap.', {
				usage: `<script lang="ts">
  import ShineBorder from '#lib/components/ShineBorder.svelte';
</script>

<ShineBorder>
  <p style="padding: 1rem">Look at me!</p>
</ShineBorder>`
			}),
			component('SwishButton', '/swishbutton', 'A button with a dot that grows to fill it with colour.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/SwishButton.test.ts', 'tests/swishbutton.spec.ts'],
				agentHint:
					'Add href to make it a link. Every other button attribute works as usual. For your own colours, set --swish-accent and --swish-on-accent together, and check that the words can be read.',
				usage: `<script lang="ts">
  import SwishButton from '#lib/components/SwishButton.svelte';
  let count = $state(0);
</script>

<SwishButton text="Pressed {count} times" onclick={() => count++} />`
			}),
			component('MagneticButton', '/magneticbutton', 'A button that leans towards your pointer, or backs away.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/MagneticButton.test.ts', 'tests/magneticbutton.spec.ts'],
				usage: `<script lang="ts">
  import MagneticButton from '#lib/components/MagneticButton.svelte';
</script>

<div style="padding: 5rem; text-align: center">
  <MagneticButton><button type="button">Pick me!</button></MagneticButton>
  <MagneticButton pull={-0.8}><button type="button">Not me</button></MagneticButton>
</div>`,
				agentHint:
					'Wrap it round one button or link, and leave some room for it to move. A pull below 0 makes it back away; do not use that on anything important. It only moves for a mouse or pen, and never with reduced motion.'
			}),
			component('ClickSpark', '/clickspark', 'Sparks fly from wherever you click.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/ClickSpark.test.ts', 'tests/bursts.spec.ts'],
				usage: `<script lang="ts">
  import ClickSpark from '#lib/components/ClickSpark.svelte';
</script>

<ClickSpark>
  <button style="padding: 1rem 2rem; font-size: 1.5rem">Hit the rock</button>
</ClickSpark>`,
				agentHint:
					'Wrap it round something people click. It adds no box of its own, so style what is inside. The sparks are decoration, and with reduced motion they do not appear.'
			}),
			component('FollowTheLeader', '/followtheleader', 'A duck and her ducklings follow your hand round a section.', {
				screenshotFile: 'FollowTheLeaderShot.webp',
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/FollowTheLeader.test.ts', 'tests/followtheleader.spec.ts'],
				usage: `<script lang="ts">
  import FollowTheLeader from '#lib/components/FollowTheLeader.svelte';
</script>

<!-- A duck, facing left. -->
{#snippet duck()}
  <svg viewBox="0 0 48 48" fill="#fbf7ee" stroke="#10151f" stroke-width="2" stroke-linejoin="round">
    <path d="M12 14a6 6 0 1 1 11 4c-1 4 3 5 8 5 4 0 8-2 11-5 1 11-5 19-15 19-9 0-15-5-14-12 0-4 2-5 2-8l-9-1c1-2 4-3 6-2Z" />
    <path d="M17 13v.1M22 40v6M30 40v6" stroke-linecap="round" />
  </svg>
{/snippet}

<FollowTheLeader followers={[duck, duck, duck, duck, duck]} late>
  <section>
    <h1>Please don’t feed the ducks</h1>
  </section>
</FollowTheLeader>

<style>
  section {
    min-height: 24rem;
    padding: 2rem 2rem 6rem;
    background: #bae6fd;
    color: #1c1917;
  }
</style>`,
				agentHint:
					'Wrap it round a whole section. The followers are decoration, so screen readers skip them, and links and buttons inside still work. They wait along the bottom, so leave some padding there. Set --follower-size on a wrapper to change their size.'
			}),
			component('LinkImageHover', '/linkimagehover', 'Links that show a picture of where they lead.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/LinkImageHover.test.ts', 'tests/link-image-hover.spec.ts'],
				usage: `<script lang="ts">
  import LinkImageHover from '#lib/components/LinkImageHover.svelte';
</script>

<!-- Any picture will do. -->
<p>
  In Agra, we finally saw the
  <LinkImageHover
    href="https://en.wikipedia.org/wiki/Taj_Mahal"
    text="Taj Mahal"
    imageSrc="https://images.unsplash.com/photo-1564507592333-c60657eea523?w=600&h=600&fit=crop"
  />.
</p>`,
				agentHint:
					'Shows for a mouse or keyboard. On a touch screen it is an ordinary link, so never put anything essential in the picture. imageAlt is only needed when the picture says more than the link does.'
			}),
			component('AnimatedBeam', '/animatedbeam', 'Pulses of light that run between things, to show what leads to what.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/AnimatedBeam.test.ts', 'tests/animatedbeam.spec.ts'],
				agentHint:
					'The picture is 100 wide and `height` tall, so x and y are easy to work out. Keep nodes at least 20 apart, so their labels have room. For light that goes both ways, add a second link the other way round.',
				usage: `<script lang="ts">
  import AnimatedBeam from '#lib/components/AnimatedBeam.svelte';
</script>

<AnimatedBeam
  nodes={[
    { id: 'hen', x: 15, y: 20, icon: '1', label: 'Hen' },
    { id: 'egg', x: 50, y: 20, icon: '2', label: 'Egg' },
    { id: 'cake', x: 85, y: 20, icon: '3', label: 'Cake' }
  ]}
  links={[
    { from: 'hen', to: 'egg', color: 'tomato' },
    { from: 'egg', to: 'cake', color: 'orange' }
  ]}
/>`
			}),
			component('OneByOne', '/onebyone', 'Things come into focus one after another as the page opens. For the top of a page.', {
				relatedFiles: ['src/lib/components/OneByOne.test.ts', 'tests/onebyone.spec.ts'],
				usage: `<script lang="ts">
  import OneByOne from '#lib/components/OneByOne.svelte';
</script>

<OneByOne gap={0.3}>
  <h1>The night train north</h1>
  <p>Bring a coat, and somebody to wake you up.</p>
  <p><a href="/tickets">Find a seat</a></p>
</OneByOne>`,
				agentHint: 'Copy OneByOne.svelte alone. Use it once, at the top of a page; for anything further down use ScrollReveal, as this one runs as soon as the page opens. Put each thing directly inside, without a box round them all, or they will arrive together.'
			}),
			component('ScrollReveal', '/scrollreveal', 'Content that moves into place as you scroll, all in CSS.', {
				relatedFiles: ['src/lib/components/ScrollReveal.test.ts', 'tests/scrollreveal.spec.ts'],
				usage: `<script lang="ts">
  import ScrollReveal from '#lib/components/ScrollReveal.svelte';
</script>

<p>Scroll down to meet them.</p>

<ScrollReveal>
  <article>First, the gate.</article>
  <article>Then the stream.</article>
  <article>Then the sea.</article>
</ScrollReveal>

<style>
  p { height: 90vh; }
  article { margin-bottom: 1rem; padding: 6rem 2rem; border-radius: 1rem; background: #cfe3ee; color: #17384a; font-size: 2rem; }
</style>`,
				agentHint:
					'Copy ScrollReveal.svelte alone. Pure CSS: animation-timeline view() moves each direct child by its position on screen. Older browsers show the content without movement. A parent with overflow: hidden stops it, so use overflow: clip.'
			}),
			component('OrbitalRing', '/orbitalring', 'Things going round in a circle, with a button to stop them.', {
				usage: `<script lang="ts">
  import OrbitalRing from '#lib/components/OrbitalRing.svelte';
  const worries = ['Did I lock the door?', 'What I said in 2009', 'Is a hot dog a sandwich?', 'Bins'];
</script>

<OrbitalRing items={worries} label="Things on my mind">
  {#snippet center()}<span style="font-size: 3rem">3am</span>{/snippet}
  {#snippet item(worry)}<small>{worry}</small>{/snippet}
</OrbitalRing>`
			}),
			component('MagnetGrid', '/magnetgrid', 'A crowd that gathers round your pointer, or gets out of its way.', {
				screenshotFile: 'MagnetGridShot.webp',
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/MagnetGrid.test.ts', 'tests/magnetgrid.spec.ts'],
				usage: `<script lang="ts">
  import MagnetGrid from '#lib/components/MagnetGrid.svelte';
</script>

<MagnetGrid repel>
  {#snippet cell(row, col)}
    <!-- A crowd of noughts, and one cross trying to fit in. -->
    {row === 4 && col === 7 ? '×' : '○'}
  {/snippet}
</MagnetGrid>`,
				agentHint: 'Decoration only: the tiles are inert, so never put links or buttons in them. To put words on top, let both share one CSS grid area, and give the words position: relative and a plain background. reach is counted in tiles, not pixels.'
			}),
			component('PixelTrail', '/pixeltrail', 'The mouse leaves a trail that fades away: square pixels, or a glowing comet.', {
				screenshotFile: 'PixelTrailShot.webp',
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/PixelTrail.test.ts', 'tests/pixeltrail.spec.ts'],
				usage: `<script lang="ts">
  import PixelTrail from '#lib/components/PixelTrail.svelte';
</script>

<PixelTrail comet>
  <section style="padding: 8rem 1rem; background: #10151f; color: #f4f1ea; text-align: center">
    <h1>Tonight: one comet, possibly you</h1>
  </section>
</PixelTrail>`,
				agentHint: 'Wrap it round a whole section, not one small thing, so there is room to move. Links, buttons and text inside keep working. For sparks on a click as well, put ClickSpark inside it. Do not use it inside something that has been scaled or turned with a CSS transform.'
			}),
			component('RippleGrid', '/ripplegrid', 'Tap a tile to send a wave of light across the grid.', {
				usage: `<script lang="ts">
  import RippleGrid from '#lib/components/RippleGrid.svelte';
</script>

<RippleGrid
  cols={9}
  rows={9}
  cellSize={28}
  colour="#40ebce"
  distanceMode="euclidean"
  onRipple={(e) => console.log('ripple at', e.row, e.col)}
/>`
			}),
			component('EqualizerBars', '/equalizerbars', 'Little bars that dance, or move to real music.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/EqualizerBars.test.ts', 'tests/equalizerbars.spec.ts'],
				usage: `<script lang="ts">
  import EqualizerBars from '#lib/components/EqualizerBars.svelte';

  // Pick any tune from your computer, and press play.
  let audio = $state<HTMLAudioElement>();
  let files = $state<FileList>();
  const tune = $derived(files?.[0] && URL.createObjectURL(files[0]));
</script>

<p style="font-size: 6rem; margin: 0"><EqualizerBars {audio} /></p>
<input type="file" accept="audio/*" aria-label="Pick a tune" bind:files />
<audio bind:this={audio} src={tune} controls></audio>

<!-- With no audio, they just dance. -->
<p><EqualizerBars bars={5} /> The fridge is humming</p>`,
				agentHint:
					'Pass it the <audio> element, kept in $state. Set the size with font-size and the colour with color on the parent. If the sound comes from another website, the audio element needs crossorigin="anonymous", or it will go silent. The bars are hidden from screen readers, so say what is playing in words.'
			}),
			component('ConfettiBurst', '/confettiburst', 'Throws confetti when something deserves it.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/ConfettiBurst.test.ts', 'tests/bursts.spec.ts'],
				usage: `<script lang="ts">
  import ConfettiBurst from '#lib/components/ConfettiBurst.svelte';

  let confetti: ConfettiBurst;
</script>

<ConfettiBurst bind:this={confetti} />

<button onclick={(event) => confetti.fire(event.currentTarget)}>I got out of bed</button>
<button onclick={(event) => confetti.fire(event.currentTarget, ['🧦'])}>I found the other sock</button>`,
				agentHint:
					'Mount it once and call fire(element, emoji) when something good happens. It is decoration, so also say what happened in words. With reduced motion nothing flies.'
			}),
			component('PhotoRing', '/photoring', 'A ring of pictures in 3D that you can spin.', {
				themeSupport: 'dual',
				relatedFiles: ['tests/photoring.spec.ts'],
				usage: `<script lang="ts">
  import PhotoRing from '#lib/components/PhotoRing.svelte';

  // Change these to pictures of your own.
  const color = (name: string) =>
    'data:image/svg+xml,' + encodeURIComponent(\`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3"><path fill="\${name}" d="M0 0h4v3H0z"/></svg>\`);

  const photos = ['Tomato', 'Orange', 'Gold', 'SeaGreen', 'SteelBlue', 'Orchid'].map((name) => ({
    src: color(name),
    alt: name
  }));
</script>

<PhotoRing {photos} label="Six colours" />`,
				agentHint:
					'Give it six to twelve pictures, and make each alt short, because it is shown under the ring. Each picture is shown at most 18rem wide, so use small files.'
			}),
			component('PhotoCube', '/photocube', 'Six pictures on the sides of a cube that you can turn.', {
				themeSupport: 'dual',
				relatedFiles: ['tests/photocube.spec.ts'],
				usage: `<script lang="ts">
  import PhotoCube from '#lib/components/PhotoCube.svelte';

  // Change these to pictures of your own.
  const color = (name: string) =>
    'data:image/svg+xml,' + encodeURIComponent(\`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path fill="\${name}" d="M0 0h1v1H0z"/></svg>\`);

  const photos = ['Tomato', 'Orange', 'Gold', 'SeaGreen', 'SteelBlue', 'Orchid'].map((name) => ({
    src: color(name),
    alt: name
  }));
</script>

<PhotoCube {photos} label="Six colours" />`,
				agentHint:
					'Give it six pictures, in this order: front, right, back, left, top, bottom. Each one is cropped to a square. Make each alt short, because it is shown under the cube.'
			}),
			component('FlipCard', '/flipcard', 'A card with two sides. Press it to turn it over.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/FlipCard.test.ts', 'src/lib/components/FlipCardTestHarness.test.svelte', 'tests/flipcard.spec.ts'],
				usage: `<script lang="ts">
  import FlipCard from '#lib/components/FlipCard.svelte';
</script>

<div class="deck">
  <FlipCard>
    {#snippet front()}
      <div class="face">What has hands, but can't clap?</div>
    {/snippet}
    {#snippet back()}
      <div class="face answer">A clock</div>
    {/snippet}
  </FlipCard>
</div>

<style>
  .deck {
    max-width: 16rem;
  }

  .face {
    display: grid;
    place-items: center;
    min-height: 18rem;
    padding: 1.5rem;
    border-radius: 1rem;
    background: #10151f;
    color: #f4f1ea;
    font: 1.5rem Georgia, serif;
    text-align: center;
  }

  .answer {
    background: #d9b45b;
    color: #10151f;
  }
</style>`,
				agentHint:
					'Give both sides a background, and leave room in the bottom right corner for the button. With several cards on a page, give each its own label. Never put anything on the back that people must see.'
			}),
			component('Tilt3D', '/tilt3d', 'A card that tips as you point at it, with light sliding across.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/Tilt3D.test.ts', 'src/lib/components/Tilt3DTestHarness.test.svelte', 'tests/tilt3d.spec.ts'],
				usage: `<script lang="ts">
  import Tilt3D from '#lib/components/Tilt3D.svelte';
</script>

<Tilt3D>
  <article>
    <h2>The Good Mug</h2>
    <p>Nobody else may use it. Nobody else has been told.</p>
  </article>
</Tilt3D>

<style>
  article {
    max-width: 16rem;
    padding: 1.5rem;
    border-radius: 1rem;
    background: #10151f;
    color: #f4f1ea;
  }
</style>`,
				agentHint:
					'Use it for a few playful cards, not a whole page of them. It is only decoration: it does nothing on touch screens or with less motion, so never make the tilt the only way to see something.'
			}),
			component('Pendulum', '/pendulum', 'Hangs something from a rope, and lets it swing.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/Pendulum.test.ts', 'src/lib/components/PendulumTestHarness.test.svelte', 'tests/pendulum.spec.ts'],
				usage: `<script lang="ts">
  import Pendulum from '#lib/components/Pendulum.svelte';
</script>

<Pendulum>
  <p class="sign">Come in, we're open</p>
</Pendulum>

<style>
  .sign {
    margin: 0;
    padding: 1rem 1.5rem;
    border-radius: 0.5rem;
    background: #14532d;
    color: white;
  }
</style>`,
				agentHint:
					'Leave room at the sides for it to swing. To swing it from a button, use bind:this and call swing(). If the swing means something, say so in words as well, because screen readers cannot see it.'
			})
		]
	},
	{
		name: 'Ambient Surfaces',
		summary: 'Full-bleed backgrounds, display shells, and atmospheric visual systems.',
		components: [
			component('AuroraBackdrop', '/aurora-backdrop', 'Slow, soft light in the sky, behind your words.', {
				usage: `<script lang="ts">
  import AuroraBackdrop from '#lib/components/AuroraBackdrop.svelte';
</script>

<div style="position: relative; height: 26rem; overflow: hidden; border-radius: 0.75rem">
  <!-- Twice as tall as the box, so the light rises from the bottom edge. -->
  <div style="position: absolute; inset: 0 0 -100%">
    <AuroraBackdrop />
  </div>
  <h2 style="position: relative; margin: 0; padding: 3rem 1rem; color: #f4f1ea; text-align: center">
    The Northern Lights are on
  </h2>
</div>`
			}),
			component('MeshGradient', '/meshgradient', 'Soft pools of colour that flow behind your words.', {
				themeSupport: 'dual',
				usage: `<script>
  import MeshGradient from '#lib/components/MeshGradient.svelte';
</script>

<MeshGradient>
  <h1>Hello</h1>
</MeshGradient>`,
				agentHint: 'Put the words inside it. colors is a list: the first fills the back, and each of the others is a moving pool. Text starts off white, so for light colours, set a dark color on your own class. Use it once or twice a page.'
			}),
			component('MembraneHero', '/membrane-hero', 'Press a stretchy surface and it presses back.', {
				usage: `<script lang="ts">
  import MembraneHero from '#lib/components/MembraneHero.svelte';
</script>

<MembraneHero label="Press the wallpaper">
  <h1>Please do not feed the wallpaper.</h1>
  <p>Pickle has found a way behind it.</p>
  {#snippet behind()}🐾{/snippet}
</MembraneHero>`,
				agentHint: 'Put headings and links between the tags. The optional behind snippet is decorative.'
			}),
			component('PerspectiveGrid', '/perspectivegrid', 'A floor of lines that rolls towards you from the horizon, behind your headline.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import PerspectiveGrid from '#lib/components/PerspectiveGrid.svelte';

  let paused = $state(false);
</script>

<PerspectiveGrid {paused}>
  <div style="min-height: 320px; display: grid; place-content: center; text-align: center">
    <h2>Somewhere behind it</h2>
    <button type="button" onclick={() => (paused = !paused)}>{paused ? 'Play' : 'Pause'}</button>
  </div>
</PerspectiveGrid>`,
				agentHint:
					'A backdrop for a headline. The content sets its height. It moves for ever, so keep a way to set paused. Change the lines with --tfe-floor-line, --tfe-floor-size, --tfe-floor-duration and --tfe-floor-horizon on a parent.'
			}),
			component('NoiseField', '/noisefield', 'Ambient grain, film-noise, and TV-static overlay.', {
				usage: `<script lang="ts">
  import NoiseField from '#lib/components/NoiseField.svelte';
</script>

<!-- The grain sits over whatever you place inside the component, so
     the heading goes in it and gives the stage its height -->
<div style="position: relative; min-height: 220px; display: grid; place-items: center; background: #0b1020; color: #e5e7eb">
  <NoiseField intensity="medium">
    <h2 style="margin: 0; text-align: center">Quiet static, loud ideas</h2>
  </NoiseField>
</div>`
			}),
			component('NeonSign', '/neonsign', 'Glowing words that stutter as they come on, with letters that have died.', {
				relatedFiles: ['src/lib/components/NeonSign.test.ts', 'tests/neon-sign.spec.ts'],
				usage: `<script lang="ts">
  import NeonSign from '#lib/components/NeonSign.svelte';

  let open = $state(true);
</script>

<h1><NeonSign text="Fresh p[l]ants" /></h1>

<div style="--neon-colour: #21d4fd; font-size: 2rem">
  <NeonSign text="Open" on={open} />
</div>
<label><input type="checkbox" bind:checked={open} /> Switch it on</label>`
			}),
			component('CRTScreen', '/crtscreen', 'Retro screen frame with scanlines and roll.', {
				usage: `<script lang="ts">
  import CRTScreen from '#lib/components/CRTScreen.svelte';
</script>

<CRTScreen profile="green" roll>
  <p>Lostfax · Page 101</p>
</CRTScreen>`
			}),
			component('HoloCard', '/holocard', 'Tilt a trading card to catch the light.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import HoloCard from '#lib/components/HoloCard.svelte';
</script>

<HoloCard palette="gold" intensity="iridescent">
  <h3>Holographic</h3>
</HoloCard>`
			}),
			component('ElectricBorder', '/electricborder', 'SVG-filter electric border effect.', {
				usage: `<script lang="ts">
  import ElectricBorder from '#lib/components/ElectricBorder.svelte';
</script>

<!-- Sparks show up best on something dark. -->
<div style="padding: 3rem; background: #10151f; color: #f4f1ea">
  <ElectricBorder palette="gold" intensity="lightning">
    <p style="margin: 0; padding: 2rem">Your cousin mended the lamp.</p>
  </ElectricBorder>
</div>`
			}),
			component('PaintChart', '/paintchart', 'Choose a paint sample to copy its hex colour.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import PaintChart from '#lib/components/PaintChart.svelte';
</script>

<PaintChart title="By the sea" paints={[
  { name: 'Sea Glass', hex: '#ACD6C7' },
  { name: 'Beach Hut', hex: '#32888A' },
  { name: 'High Tide', hex: '#123F52' }
]} />`,
				agentHint: 'Pass an array of paint names and six-digit hex colours. Copying needs a secure page or localhost.'
			})
		]
	},
	{
		name: 'Data & Visualisation',
		summary: 'Tables, charts, hierarchy, graph, and relationship visualisations.',
		components: [
				component('Sparkline', '/sparkline', 'Tiny inline SVG trend line for tables, stat cards, and dashboards.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import Sparkline from '#lib/components/Sparkline.svelte';
  const data = [12, 15, 13, 19, 22, 21, 27];
</script>

<div style="width: 90px; height: 24px;">
  <Sparkline {data} stroke="#16a34a" width={90} height={24} fill last label="Sessions" />
</div>`
			}),
			component('LineChart', '/linechart', 'Compare readings across lines with a tap or arrow keys.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import LineChart from '#lib/components/LineChart.svelte';

  const series = [
    { name: 'Biscuits left', colour: '#df702a', points: [{ x: 8, y: 24 }, { x: 9, y: 22 }, { x: 10, y: 19 }, { x: 11, y: 9 }] }
  ];
</script>

<LineChart {series} xLabel="Hour" yLabel="Biscuits" />`
			}),
			component('BarChart', '/barchart', 'Compares numbers, with bars side by side or piled up. No SVG, and it works without JavaScript.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import BarChart from '#lib/components/BarChart.svelte';

  const categories = [
    { label: 'Mon', values: { Pickle: 3, Toast: 5 } },
    { label: 'Tue', values: { Pickle: 7, Toast: 2 } }
  ];
  const series = [
    { name: 'Pickle', colour: '#0d9488' },
    { name: 'Toast', colour: '#d9622b' }
  ];
</script>

<BarChart {categories} {series} ariaLabel="Trips to the door" />`
			}),
			component('DonutChart', '/donutchart', 'A donut or pie chart, with a list that says what each slice is.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import DonutChart from '#lib/components/DonutChart.svelte';

  const data = [
    { label: 'Direct', value: 45, colour: '#6366f1' },
    { label: 'Search', value: 30, colour: '#10b981' },
    { label: 'Social', value: 25, colour: '#f59e0b' }
  ];
</script>

<DonutChart {data} centre="visits" ariaLabel="Where visitors came from" />`
			}),
			component('DataGrid', '/datagrid', 'A table that sorts, searches and turns into cards on a phone.', {
				themeSupport: 'dual',
				source: 'src/lib/components/DataGridBasic.svelte',
				docs: 'src/lib/components/DataGridBasic.md',
				relatedFiles: [
					'src/lib/components/DataGridAdvanced.svelte',
					'src/lib/components/DataGridFilters.svelte',
					'src/lib/components/DataGridAdvanced.md',
					'src/lib/components/DataGridFilters.md'
				],
				usage: `<script lang="ts">
  import DataGridBasic, { type DataGridColumn } from '#lib/components/DataGridBasic.svelte';

  const columns: DataGridColumn[] = [
    { id: 'name', header: 'Name' },
    { id: 'job', header: 'Job' },
    { id: 'salary', header: 'Salary', type: 'number', formatter: (pounds) => '£' + pounds.toLocaleString('en-GB') },
    { id: 'hired', header: 'Hired', type: 'date' }
  ];
  const data = [
    { id: 1, name: 'Lady Agatha', job: 'Walks through walls', salary: 84000, hired: '1742-10-31' },
    { id: 2, name: 'Chef Boyle', job: 'Soup', salary: 45000, hired: '1926-04-01' },
    { id: 3, name: 'Gerald', job: 'Is a bat', salary: 4000, hired: '2024-02-29' }
  ];
</script>

<DataGridBasic {data} {columns} label="Staff" />`,
				agentHint:
					'DataGridBasic is one file and needs nothing installed. Write days as text, such as 2026-06-20. To put a button or a badge in a cell, use the cell snippet. For thousands of rows, or for editing, use DataGridAdvanced, which needs @svar-ui/svelte-grid. It never saves anything itself: do that in onCellEdit and onDelete, and throw to put things back.'
			}),
			component('CalendarHeatmap', '/calendarheatmap', 'See busy days across a year or month by month.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import CalendarHeatmap from '#lib/components/CalendarHeatmap.svelte';
  const data = [
    { date: '2026-01-30', value: 3 },
    { date: '2026-02-01', value: 7 },
    { date: '2026-02-02', value: 0 }
  ];
</script>

<!-- Keep the sample dates visible whenever you paste this example. -->
<CalendarHeatmap {data} startDate={new Date(2026, 0, 1)} endDate={new Date(2026, 1, 2)} />`
			}),
			component('Gantt', '/gantt', 'See who’s doing what and which jobs have to wait.', {
				screenshotFile: 'GanttShot.webp',
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import Gantt from '#lib/components/Gantt.svelte';
  import type { GanttTask } from '#lib/components/Gantt.svelte';

  const tasks: GanttTask[] = [
    { id: 'spec',   name: 'Spec',          start: '2026-05-01', end: '2026-05-05', progress: 100 },
    { id: 'kick',   name: 'Kick-off',      start: '2026-05-06', end: '2026-05-06', isMilestone: true, dependencies: ['spec'] },
    { id: 'build',  name: 'Build',         start: '2026-05-07', end: '2026-05-15', progress: 35, dependencies: ['kick'] },
    { id: 'qa',     name: 'QA',            start: '2026-05-14', end: '2026-05-18', dependencies: ['build'] },
    { id: 'launch', name: 'Launch',        start: '2026-05-20', end: '2026-05-20', isMilestone: true, dependencies: ['qa'] }
  ];
</script>

<Gantt {tasks} showDependencies showProgress />`,
				agentHint: 'Pure Svelte 5 + SVG, zero deps. Drop in tasks with start/end dates; pass `dependencies: []` for arrows; set `isMilestone: true` for diamonds.'
			}),
			component('BubblePacking', '/bubblepacking', 'Compare values by size and pick a bubble for details.', {
				usage: `<script lang="ts">
  import BubblePacking from '#lib/components/BubblePacking.svelte';
  const data = [
    { id: 'a', label: 'Alpha', value: 64 },
    { id: 'b', label: 'Beta', value: 42 },
    { id: 'c', label: 'Gamma', value: 28 }
  ];
</script>

<BubblePacking {data} width={520} height={420} />`
			}),
			component('RadialCluster', '/radialcluster', 'Explore one branch of a tree at a time, with names around a circle.', {
				usage: `<script lang="ts">
  import RadialCluster from '#lib/components/RadialCluster.svelte';
  const tree = { name: 'Root', children: [{ name: 'A' }, { name: 'B' }] };
</script>

<RadialCluster data={tree} width={520} height={520} />`
			}),
			component('Sunburst', '/sunburst', 'Choose a slice to see how it breaks down into smaller parts.', {
				usage: `<script lang="ts">
  import Sunburst from '#lib/components/Sunburst.svelte';
  const tree = {
    name: 'root',
    children: [
      { name: 'A', value: 60 },
      { name: 'B', value: 40, children: [{ name: 'B1', value: 25 }, { name: 'B2', value: 15 }] }
    ]
  };
</script>

<Sunburst data={tree} width={480} height={480} />`
			}),
			component('WordCloud', '/wordcloud', 'Words sized by how much they matter.', {
				themeSupport: 'dual',
				usage: `<script>
  import WordCloud from '#lib/components/WordCloud.svelte';

  const words = [
    { text: 'coffee', weight: 9 },
    { text: 'toast', weight: 6 },
    { text: 'eggs', weight: 5 },
    { text: 'tea', weight: 3 },
    { text: 'jam', weight: 1 }
  ];
</script>

<WordCloud {words} label="Breakfast foods, by votes" />`,
				agentHint: 'Copy WordCloud.svelte. weight can be any number. Give a word an href to make it a link, or pass onWordClick to make them all buttons. Pass palette for your own colours, and check they can be read on your background.'
			}),
			component('Sankey', '/sankey', 'Shows where your time or money went. Press a box to see inside it.', {
				themeSupport: 'dual',
				source: 'src/lib/components/ExpandableSankey.svelte',
				docs: 'src/lib/components/Sankey.md',
				relatedFiles: ['src/lib/components/ExpandableSankey.test.ts', 'tests/sankey.spec.ts'],
				usage: `<script lang="ts">
  import ExpandableSankey, { type SankeyLink, type SankeyNode } from '#lib/components/ExpandableSankey.svelte';

  // Anything with a parent is inside that box, until somebody opens it.
  const nodes: SankeyNode[] = [
    { id: 'pay', label: 'Pocket money' },
    { id: 'sweets', label: 'Sweets' },
    { id: 'sherbet', label: 'Sherbet', parent: 'sweets' },
    { id: 'toffee', label: 'Toffee', parent: 'sweets' },
    { id: 'comic', label: 'A comic' },
    { id: 'me', label: 'Me' },
    { id: 'sister', label: 'My sister' }
  ];

  // Only the smallest amounts. The totals are added up for you.
  const links: SankeyLink[] = [
    { source: 'pay', target: 'sherbet', value: 2 },
    { source: 'pay', target: 'toffee', value: 1 },
    { source: 'pay', target: 'comic', value: 3 },
    { source: 'sherbet', target: 'me', value: 2 },
    { source: 'toffee', target: 'sister', value: 1 },
    { source: 'comic', target: 'me', value: 3 }
  ];
</script>

<ExpandableSankey {nodes} {links} format={(value) => '£' + value} label="Where my pocket money went" />`,
				agentHint:
					'Give links only the smallest amounts. If a box has others inside it, never also give a total for that box to the same place, or it is counted twice. Boxes are drawn in the order of nodes, so reorder them to uncross bands. It is a list below 32rem of space, and a diagram above. For charts that people edit, use FlowChart.'
			}),
			component('FlowChart', '/flowchart', 'Make your own flow charts: drag boxes, join them with arrows and type in them.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/FlowChart.test.ts', 'tests/flowchart.spec.ts'],
				usage: `<script lang="ts">
  import FlowChart, { type FlowArrow, type FlowBox } from '#lib/components/FlowChart.svelte';

  // x and y are the middle of each box.
  let boxes = $state<FlowBox[]>([
    { id: 'kettle', text: 'Boil the kettle', x: 80, y: 64 },
    { id: 'milk', text: 'Milk?', x: 80, y: 184 },
    { id: 'pour', text: 'Pour it in', x: 240, y: 184 }
  ]);
  let arrows = $state<FlowArrow[]>([
    { from: 'kettle', to: 'milk' },
    { from: 'milk', to: 'pour', text: 'yes' }
  ]);
</script>

<FlowChart bind:boxes bind:arrows label="How to make tea" />`,
				agentHint: 'For charts that people edit. Use bind:boxes and bind:arrows to get the changes back, and JSON.stringify to save them. x and y are the middle of a box, in pixels. Leave about 160 pixels between middles across, and 120 down. Set --flow-chart-box on a wrapper to change the colour. To write a chart as text, use TextDiagram. For cards that people only explore, use ExplainerCanvas.'
			}),
			component('TextDiagram', '/textdiagram', 'Write a few words and get a flow chart.', {
				themeSupport: 'dual',
				dependencies: ['pele'],
				usage: `<script>
  import TextDiagram from '#lib/components/TextDiagram.svelte';

  const tea = \`flowchart TD
    A[Boil the kettle] --> B{Milk?}
    B -- yes --> C[Add milk]
    B -- no --> D[Drink it black]\`;
</script>

<TextDiagram text={tea} label="How to make tea" />`,
				agentHint: 'Copy TextDiagram.svelte and install pele. text is a Mermaid flowchart. The first line must be flowchart TD (top down) or flowchart LR (left to right). For another kind of Mermaid diagram, import it from pele/diagrams and add it to register().'
			}),
			component('ExplainerCanvas', '/explainercanvas', 'A board of cards joined by threads. Open one, then follow a thread to the next.', {
				themeSupport: 'dual',
				source: 'src/lib/components/ExplainerCanvas.svelte',
				relatedFiles: ['src/lib/components/ExplainerCanvas.test.ts', 'tests/explainercanvas.spec.ts'],
				usage: `<script lang="ts">
  import ExplainerCanvas from '#lib/components/ExplainerCanvas.svelte';

  // x and y are where each card goes, in pixels. links are the cards it leads to.
  const clues = [
    { id: 'goose', title: 'The goose', x: 0, y: 0, links: ['door', 'bread'], words: 'Found in the kitchen on Tuesday. It has declined to comment.' },
    { id: 'door', title: 'The back door', x: 340, y: 40, links: ['you'], words: 'Not forced. A goose can’t do handles.' },
    { id: 'bread', title: 'The missing loaf', x: 60, y: 260, links: ['you'], words: 'Cut into slices, so we can rule out the goose.' },
    { id: 'you', title: 'You', x: 360, y: 300, words: 'You like geese. And you’ve just read the whole file.' }
  ];
</script>

<ExplainerCanvas cards={clues} label="Who let the goose in?">
  {#snippet children(clue)}
    <p>{clue.words}</p>
  {/snippet}
</ExplainerCanvas>`,
				agentHint:
					'Each card needs an id, a title, and x and y in pixels from the top left. A card is 220px wide, so leave at least 260 between columns. links holds the ids of the cards it leads to. Add any other fields, and draw them in the children snippet. The optional cover snippet draws what shows before a card is opened: never put a link or a button in it. If the board is wider than its space, add seeAll so it starts with everything in view. Set --explainer-height for a taller board. Under 40rem of space it is a list, so nothing should depend on where the cards are.'
			})
		]
	},
	{
		name: 'Media & Portfolio',
		summary: 'Image comparison, galleries, and portfolio-grade presentation.',
		components: [
			component('CinemaReel', '/cinemareel', 'A dark cinema for photographs. A spotlight finds each one as you scroll, and then it lights up.', {
				relatedFiles: ['src/lib/components/CinemaReel.test.ts', 'tests/cinemareel.spec.ts'],
				usage: `<script lang="ts">
  import CinemaReel from '#lib/components/CinemaReel.svelte';

  // Put your own photos in the static folder, and write '/beach.jpg' here.
  const stills = [
    { src: 'https://picsum.photos/seed/cinema-one/1600/900', alt: 'A placeholder photograph', title: 'The first one' },
    { src: 'https://picsum.photos/seed/cinema-two/1600/900', alt: 'Another placeholder', title: 'The second one', text: 'With a line underneath.' },
    { src: 'https://picsum.photos/seed/cinema-three/1600/900', alt: 'A third placeholder', title: 'The last one' }
  ];
</script>

<CinemaReel {stills} />`,
				agentHint: 'Copy CinemaReel.svelte alone. Give every picture meaningful alt text, and use wide ones, about 1600 pixels across. Do not put it inside anything with overflow: hidden, as that stops the light following the page; use overflow: clip instead. It is dark in both themes; change --cinema-reel-background and --cinema-reel-ink to suit.'
			}),
			component('Kintsugi', '/kintsugi', 'Pictures that arrive in pieces, come together as you scroll, and are mended with gold.', {
				relatedFiles: ['src/lib/components/Kintsugi.test.ts', 'tests/kintsugi.spec.ts'],
				usage: `<script lang="ts">
  import Kintsugi from '#lib/components/Kintsugi.svelte';

  // Put your own photos in the static folder, and write '/bowl.jpg' here.
  const pictures = [
    { src: 'https://picsum.photos/seed/mended-one/1200/800', alt: 'A placeholder photograph', title: 'The first one' },
    { src: 'https://picsum.photos/seed/mended-two/1200/800', alt: 'Another placeholder', title: 'The second one', text: 'With a line underneath.' },
    { src: 'https://picsum.photos/seed/mended-three/1200/800', alt: 'A third placeholder', title: 'The last one' }
  ];
</script>

<Kintsugi {pictures} />`,
				agentHint: 'Copy Kintsugi.svelte alone. Give every picture meaningful alt text, and use wide ones, about 1200 pixels across; they are cropped to 3:2. Do not put it inside anything with overflow: hidden, as that stops the pieces following the page; use overflow: clip instead. Dark pictures show the gold best. Change it with --tfe-kintsugi-gold.'
			}),
			component('ComicReader', '/comicreader', 'Read a comic panel by panel, with a camera that glides around the page.', {
					themeSupport: 'dual',
					usage: `<script>
  import ComicReader from '#lib/components/ComicReader.svelte';
</script>

<ComicReader title="The lost sock">
  <p class="panel">Monday. One sock is missing.</p>
  <p class="panel">The cat looks very pleased.</p>
  <p class="panel" style="grid-column: span 6">Mystery solved.</p>
</ComicReader>

<style>
  .panel { box-sizing: border-box; padding: 6cqi 3cqi; border: 3px solid black; background: gold; color: black; font: bold 4cqi sans-serif; text-align: center; }
</style>`,
					agentHint: 'Copy ComicReader.svelte. Everything directly inside is a panel, in reading order: use img with alt text, or figure with a caption. Panels are half a row wide; set grid-column to span 6 for a full row. Size text in cqi so it grows with the zoom.'
				}),
				component('CinematicPreloader', '/cinematicpreloader', 'A film countdown, then the curtain lifts on your page.', {
					relatedFiles: ['src/lib/components/CinematicPreloader.test.ts', 'tests/preloader.spec.ts'],
					usage: `<script lang="ts">
  import CinematicPreloader from '#lib/components/CinematicPreloader.svelte';
</script>

<CinematicPreloader>
  <h1>Welcome</h1>
  <p>Your page goes here.</p>
</CinematicPreloader>`,
					agentHint:
						'This is an opening, not a loading indicator: it does not wait for anything. Use it on one page, such as a launch page, and keep it short, because people see it on every visit.'
				}),
				component('NegativeDevelop', '/negativedevelop', 'Images enter the viewport as inverted film negatives and slowly develop into color.', {
					usage: `<script lang="ts">
  import NegativeDevelop from '#lib/components/NegativeDevelop.svelte';
</script>

<!-- Any picture address will do; this one is a mountain lake. -->
<NegativeDevelop
  src="https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=800&h=500&fit=crop"
  alt="A lake among mountains"
  duration={4000}
/>`
				}),
				component('BeforeAfter', '/beforeafter', 'Drag the line to see what changed.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/BeforeAfter.test.ts', 'tests/beforeafter.spec.ts'],
				usage: `<script lang="ts">
  import BeforeAfter from '#lib/components/BeforeAfter.svelte';
</script>

<!-- Swap in any two pictures of the same shape. -->
<BeforeAfter
  before="https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&h=500&fit=crop&sat=-100"
  after="https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&h=500&fit=crop"
  beforeAlt="Misty green hills, in black and white"
  afterAlt="The same hills, in colour"
/>`,
				agentHint:
					'Use two pictures of the same shape, taken from the same spot. Write beforeAlt and afterAlt so that someone who cannot see them learns what changed. It fills the width of whatever is around it. bind:position tells you where the line is, from 0 to 100.'
			}),
			component('AudioPlayer', '/audioplayer', 'Plays a sound, with its name and a picture. Press play on one, and the others stop.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/AudioPlayer.test.ts', 'tests/audioplayer.spec.ts'],
				files: ['static/audio/fridge.mp3', 'static/img/photos/kitchen.webp'],
				usage: `<script lang="ts">
  import AudioPlayer from '#lib/components/AudioPlayer.svelte';
</script>

<!-- Copy fridge.mp3 into static/audio and kitchen.webp into static/img/photos, or use your own. -->
<AudioPlayer src="/audio/fridge.mp3" title="Fridge, 3am" artist="The Kitchen" picture="/img/photos/kitchen.webp" />`,
				agentHint:
					'An ordinary <audio> with buttons drawn on top. The browser shows its own until JavaScript arrives. Anything else, such as loop, preload or onended, goes to the <audio>. There is no volume slider, as iPhones ignore one. Set --player-colour to change its colour.'
			}),
			component('WaveformSeekBar', '/waveformseekbar', 'The shape of a whole song, which you click or drag to move through it.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/WaveformSeekBar.test.ts'],
				files: ['static/audio/sample-tune.mp3'],
				usage: `<script lang="ts">
  import WaveformSeekBar from '#lib/components/WaveformSeekBar.svelte';

  let audioEl = $state<HTMLAudioElement>();
</script>

<!-- Any MP3 works; this short tune was generated by code for this repository, so it is free to use. Copy static/audio/sample-tune.mp3 too. -->
<audio bind:this={audioEl} src="/audio/sample-tune.mp3" preload="metadata"></audio>
<button onclick={() => (audioEl?.paused ? audioEl.play() : audioEl?.pause())}>Play / Pause</button>
<WaveformSeekBar audio={audioEl} height={72} />`,
				agentHint:
				'Click-to-seek waveform for songs and short clips. It fetches and decodes the whole file to draw it, so avoid hour-long recordings; a file on another site needs CORS, or the bars stay flat. A native range input does the seeking.'
			}),
			component('DomeGallery', '/domegallery', 'A globe covered in pictures. Spin it any way you like, and press one to see it large.', {
				themeSupport: 'dual',
				relatedFiles: ['src/lib/components/DomeGallery.test.ts', 'tests/domegallery.spec.ts'],
				usage: `<script lang="ts">
  import DomeGallery from '#lib/components/DomeGallery.svelte';

  // Swap in your own pictures. They repeat until the globe is covered.
  const picture = (id: string) => \`https://images.unsplash.com/photo-\${id}?w=600&h=600&fit=crop\`;
  const photos = [
    { src: picture('1506905925346-21bda4d32df4'), alt: 'Snowy mountains above the clouds' },
    { src: picture('1505142468610-359e7d316be0'), alt: 'Waves on a beach' },
    { src: picture('1441974231531-c6227db76b6e'), alt: 'Sunlight in a forest' },
    { src: picture('1476514525535-07fb3b4ae5f1'), alt: 'A boat on a mountain lake' },
    { src: picture('1469474968028-56623f02e42e'), alt: 'Sunrise over a valley' }
  ];
</script>

<DomeGallery {photos} label="Holiday photos" />`,
				agentHint:
					'Give every picture an alt, as it is shown under the large picture as well as read out. Around 20 different pictures look best, and 600px squares are plenty. It sets its own height, and is as wide as its space, up to 38rem. To change that, change --size in the styles. A finger has to start sideways to turn it, so people can still scroll past.'
			}),
			component('PortfolioPhotographer', '/portfolio-photographer', 'The top of a photographer’s page. Black and white photos turn to colour as they pass through a lens.', {
				relatedFiles: ['src/lib/components/PortfolioPhotographer.test.ts', 'tests/portfolio-photographer.spec.ts'],
				files: inComponents('Marquee.svelte'),
				usage: `<script lang="ts">
  import PortfolioPhotographer from '#lib/components/PortfolioPhotographer.svelte';

  // Put your own photos in the static folder, and write '/beach.jpg' here.
  const photos = [
    { src: 'https://picsum.photos/seed/portfolio-one/900/600', alt: 'A placeholder photograph' },
    { src: 'https://picsum.photos/seed/portfolio-two/900/600', alt: 'Another placeholder', shape: '4 / 5' },
    { src: 'https://picsum.photos/seed/portfolio-three/900/600', alt: 'A third placeholder', shape: '1 / 1' }
  ];
</script>

<PortfolioPhotographer {photos}>
  <h1>Your name</h1>
  <p>Photographs of quiet places</p>
</PortfolioPhotographer>`,
				agentHint: 'Copy PortfolioPhotographer.svelte and Marquee.svelte into the same folder. Give every photo meaningful alt text. It is dark in both themes; change --portfolio-background and --portfolio-ink to suit the page. Three or more photos look best.'
			}),
				component('Lightbox', '/lightbox', 'A gallery whose pictures grow to fill the screen. Swipe, pinch to look closer, or play a video.', {
					themeSupport: 'dual',
					relatedFiles: ['src/lib/components/Lightbox.test.ts'],
					usage: `<script lang="ts">
  import Lightbox from '#lib/components/Lightbox.svelte';

  // Any pictures will do.
  const items = [
    {
      id: 'first',
      title: 'First photo',
      src: 'https://picsum.photos/seed/lightbox-one/1200/800',
      alt: 'A placeholder photograph',
      caption: 'Placeholder image from picsum.photos'
    },
    {
      id: 'second',
      title: 'Second photo',
      src: 'https://picsum.photos/seed/lightbox-two/1200/800',
      alt: 'Another placeholder photograph'
    }
  ];
</script>

<Lightbox {items} />`,
					agentHint:
						'Copy Lightbox.svelte alone. Give every item meaningful alt text. If the photos are large, add a smaller copy of each as "small". For videos, set type to "video" and add a captions file.'
				})
		]
	},
	{
		name: 'Data-Backed Workflows',
		summary: 'Examples that benefit from real persistence and public demo data.',
		components: [
			component('TerminalWindow', '/terminalwindow', 'A little show in a terminal: somebody types, and something answers.', {
				relatedFiles: ['src/lib/components/TerminalWindow.test.ts', 'tests/terminalwindow.spec.ts'],
				usage: `<script lang="ts">
  import TerminalWindow from '#lib/components/TerminalWindow.svelte';
</script>

<TerminalWindow
  title="kitchen"
  lines={[
    { type: 'command', text: 'feed --who the-cat' },
    { type: 'output', text: '✓ The cat was fed. The cat denies it.' },
    { type: 'command', text: 'water plants' },
    { type: 'error', text: 'The cactus says no, thank you.' }
  ]}
/>`,
				agentHint:
					'It never runs anything. Each line has a type (command, output or error) and a text. Commands are typed out, and Copy takes only the commands. It starts when it is seen, and people can skip it or play it again. For code to read and take away, use CodeBlock.'
			}),
				component('Editor', '/editor', 'A pop-up form for adding or changing a card, with a live preview.', {
				themeSupport: 'dual',
				source: 'src/lib/components/Editor.svelte',
				docs: 'src/lib/components/Editor.md',
				relatedFiles: [
					'src/lib/server/editorData.ts',
					'src/routes/editor/+page.server.ts',
					'src/routes/editor/api/+server.ts'
				],
				usage: `<script lang="ts">
  import Editor from '#lib/components/Editor.svelte';
  import type { EditorData } from '#lib/components/Editor.svelte';

  let open = $state(false);
  let saved = $state<EditorData[]>([]);

  // A real app would send the card to its own server here. If that fails,
  // throw an error: the form stays open and shows its message.
  function handleSave(data: EditorData) {
    saved.push(data);
    open = false;
  }
</script>

<button onclick={() => (open = true)}>New item</button>

{#if open}
  <Editor onSave={handleSave} onCancel={() => (open = false)} />
{/if}

{#if saved.length}
  <h2>Saved on this page</h2>
  <ul>
    {#each saved as item, i (i)}
      <li>{item.heading}</li>
    {/each}
  </ul>
{/if}`,
				agentHint:
					'The example keeps saved entries on the page. To persist, write an onSave that calls your own API, closes the dialog once that succeeds, and throws if it fails; the site pairs the component with editorData server helpers and /editor/api routes, which need DATABASE_URL.'
			}),
			component('FolderFiles', '/folderfiles', 'A filing cabinet: open a folder, then click or drag files to pick them.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import FolderFiles from '#lib/components/FolderFiles.svelte';
  import type { Folder, FileItem } from '#lib/components/FolderFiles.svelte';

  const folders: Folder[] = [
    { id: 1, label: 'Projects', color: '#2563eb', description: 'What we are working on now' },
    { id: 2, label: 'Archive', color: '#64748b', description: 'Finished, but worth keeping' }
  ];
  const files: FileItem[] = [
    {
      id: 1,
      folderId: 1,
      title: 'Spring brief',
      previewText: 'What the spring release needs to say, in one page.'
    },
    { id: 2, folderId: 1, title: 'Wireframes', previewText: 'Low-fidelity sketches of the new cards.' },
    { id: 3, folderId: 2, title: '2025 review', previewText: 'Last year, in numbers and a few words.' }
  ];

  // The ids of the files that have been picked.
  let selectedIds = $state<number[]>([]);
</script>

<FolderFiles {folders} {files} bind:selectedIds />

<p>{selectedIds.length} selected</p>`
			})
		]
	},
	{
		name: 'Maps & Location',
		summary: 'Geographic interfaces, routing demos, and location-aware visualisations.',
		components: [
			component('Maps', '/maps', 'Interactive Leaflet maps with markers and search.', {
				themeSupport: 'dual',
				source: 'src/lib/components/MapMarkers.svelte',
				docs: 'src/lib/components/Maps.md',
				dependencies: ['leaflet', '@types/leaflet'],
				files: inComponents('MapBasic.svelte'),
				relatedFiles: [
					'src/lib/components/MapBasic.svelte',
					'src/lib/components/MapSearch.svelte',
					'src/lib/components/MapMarkers.svelte'
				],
				usage: `<script lang="ts">
  import MapMarkers from '#lib/components/MapMarkers.svelte';
  import type { MapMarker } from '#lib/components/MapMarkers.svelte';

  let markers = $state<MapMarker[]>([
    { id: 1, title: 'Trafalgar Square', position: { lat: 51.508, lng: -0.128 } }
  ]);
</script>

<!-- editable lets visitors add, move, rename and delete pins. Leave it off to just show places. -->
<MapMarkers bind:markers editable height={480} />

<p>{markers.length} saved places</p>`,
				agentHint:
					'Copy MapBasic.svelte alongside MapMarkers.svelte. Leaflet styles are included. MapSearch is a separate file for finding places, and has no search service of its own: ask the user which one to use, and pass it as the search prop. If they choose OpenStreetMap\'s free one, first tell them to read https://operations.osmfoundation.org/policies/nominatim/. It allows at most one search a second across the whole site and forbids searching as someone types. Call it from a server route, as Maps.md shows.'
			}),
			component('Location', '/maps/location', 'Locate-me, delivery, and routing demos.', {
				themeSupport: 'dual',
				source: 'src/lib/components/MapLocateMe.svelte',
				docs: 'src/lib/components/Location.md',
				dependencies: ['leaflet', '@types/leaflet'],
				files: inComponents('MapBasic.svelte'),
				relatedFiles: ['src/lib/components/MapRouting.svelte'],
				usage: `<script lang="ts">
  import MapLocateMe from '#lib/components/MapLocateMe.svelte';
</script>

<MapLocateMe />`,
				agentHint:
					'Copy MapBasic.svelte alongside MapLocateMe.svelte. Finding someone\'s location needs HTTPS or localhost. MapRouting has no routing service of its own: ask the user which one to use, and pass it as the route prop. Location.md has a server route for OpenStreetMap\'s free one, whose rules allow at most one request a second. Only list a way of travelling in modes if the service really supports it.'
			}),
			component('GlobePresence', '/globepresence', 'Turn a dotted globe to find cities and see their local times.', {
				themeSupport: 'dual',
				usage: `<script lang="ts">
  import GlobePresence from '#lib/components/GlobePresence.svelte';

  // Each marker needs an id, a name and a position; value and color are optional.
  const markers = [
    { id: 'london', name: 'London', lat: 51.5, long: -0.1, value: 0.8 },
    { id: 'newyork', name: 'New York', lat: 40.7, long: -74.0, value: 0.6 },
    { id: 'tokyo', name: 'Tokyo', lat: 35.7, long: 139.7, value: 0.9 }
  ];
</script>

<GlobePresence {markers} autoRotate />`
			}),
			component('GeoViz', '/geo', 'Compare places by shading regions, sizing bubbles or drawing spikes.', {
				themeSupport: 'dual',
				screenshotFile: 'GeoVizShot.webp',
				source: 'src/lib/components/GeoMap.svelte',
				docs: 'src/lib/components/GeoViz.md',
				dependencies: ['d3-geo', '@types/d3-geo', '@types/geojson'],
				usage: `<script lang="ts">
  import GeoMap from '#lib/components/GeoMap.svelte';
  import type { FeatureCollection } from 'geojson';

  // Give each feature an id and list its outer corners clockwise for D3.
  const geojson: FeatureCollection = {
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', id: 'north', properties: { name: 'North' },
        geometry: { type: 'Polygon', coordinates: [[[-3, 54], [-3, 56], [0, 56], [0, 54], [-3, 54]]] } },
      { type: 'Feature', id: 'south', properties: { name: 'South' },
        geometry: { type: 'Polygon', coordinates: [[[-3, 51], [-3, 54], [0, 54], [0, 51], [-3, 51]]] } }
    ]
  };

  const data = [{ id: 'north', value: 42 }, { id: 'south', value: 78 }];
</script>

<GeoMap {geojson} {data} label="Apologies per day" />`
			})
			]
		},
		{
			name: 'Auth & OSS Demo',
			summary: 'Better Auth flows and protected-route examples for public demos.',
		components: [
			component('Auth Demo', '/auth', 'Better Auth sign-in, sign-up, and demo-account entry.', {
				screenshotFile: 'AuthShot.webp',
				source: 'src/routes/auth/+page.svelte',
				docs: 'src/lib/components/AuthStatus.md',
				dependencies: ['better-auth'],
				relatedFiles: [
					'src/hooks.server.ts',
					'src/lib/server/auth.ts',
					'src/lib/server/betterAuth.ts',
					'src/lib/auth-client.ts',
					'src/lib/components/AuthStatus.svelte',
					'src/routes/auth/sign-in/[...rest]/+page.svelte',
					'src/routes/auth/sign-up/[...rest]/+page.svelte',
					'database/schema_better_auth.sql'
				],
				files: [
					'src/lib/auth-client.ts',
					'src/lib/server/auth.ts',
					...inComponents('AuthStatus.svelte')
				],
				usage: `<script lang="ts">
  // /auth shows the public sign-in / sign-up flow.
  // For protected routes, gate them with the helper:
  // src/routes/(protected)/+layout.server.ts
  import { requireAuth } from '#lib/server/auth.ts';

  export const load = (event) => {
    const userId = requireAuth(event);
    return { userId };
  };
</script>`,
				agentHint:
					'Copy the Better Auth server/client wiring together; do not copy only the visual auth page.'
			}),
			component('Dashboard', '/dashboard', 'Protected route example with session data.', {
				source: 'src/routes/(protected)/dashboard/+page.svelte',
				docs: 'src/lib/components/AuthStatus.md',
				demo: 'src/routes/(protected)/dashboard/+page.svelte',
				dependencies: ['better-auth'],
				files: [
					'src/lib/auth-client.ts',
					...inComponents(
						'StatCard.svelte',
						'AvatarStack.svelte',
						'BadgePill.svelte',
						'AlertBanner.svelte',
						'KbdShortcut.svelte',
						'Spinner.svelte'
					)
				],
				usage: `<script lang="ts">
  // /dashboard is a protected route under the (protected) group.
  // The (protected)/+layout.server.ts calls requireAuth(event).
  // Here you receive the authenticated user via locals.

  // src/routes/(protected)/dashboard/+page.server.ts
  export const load = ({ locals }) => {
    return {
      userId: locals.user?.id ?? null,
      userName: locals.user?.name ?? null
    };
  };
</script>`,
				agentHint:
					'This is a protected route example; pair it with hooks.server.ts and the Better Auth setup.'
			}),
			component('Profile', '/profile', 'Protected user profile view.', {
				source: 'src/routes/(protected)/profile/+page.svelte',
				docs: 'src/lib/components/AuthStatus.md',
				demo: 'src/routes/(protected)/profile/+page.svelte',
				dependencies: ['better-auth'],
				files: [
					'src/lib/auth-client.ts',
					...inComponents(
						'Avatar.svelte',
						'BadgePill.svelte',
						'AlertBanner.svelte',
						'Spinner.svelte',
						'KbdShortcut.svelte',
						'Drawer.svelte'
					)
				],
				usage: `<script lang="ts">
  // /profile is a protected route. Display + edit user details
  // through the Better Auth client.

  // src/routes/(protected)/profile/+page.svelte
  import { authClient } from '#lib/auth-client.ts';

  async function signOut() {
    await authClient.signOut();
    window.location.href = '/';
  }
</script>

<button onclick={signOut}>Sign out</button>`,
				agentHint:
					'This is a protected route example; pair it with hooks.server.ts and the Better Auth setup.'
			})
		]
	}
];

export const componentCount = componentCategories.reduce(
	(total, category) => total + category.components.length,
	0
);

const normalizeHref = (href: string) => {
	const [path] = href.split(/[?#]/);
	if (!path || path === '/') return '/';
	return path.endsWith('/') ? path.slice(0, -1) : path;
};

export const componentCatalogEntries: ComponentCatalogEntry[] = componentCategories.flatMap((category) =>
	category.components.map((item) => ({ category, item }))
);

export function getCatalogEntryByHref(href: string): ComponentCatalogEntry | undefined {
	const currentPath = normalizeHref(href);
	return componentCatalogEntries.find(({ item }) => normalizeHref(item.href) === currentPath);
}

export function isCatalogComponentPath(href: string): boolean {
	return Boolean(getCatalogEntryByHref(href));
}

export interface ShelfNavigationLink {
	name: string;
	href: string;
	description: string;
}

export interface ShelfNavigation {
	shelf: string;
	index: number;
	total: number;
	previous?: ShelfNavigationLink;
	next?: ShelfNavigationLink;
}

const toShelfNavigationLink = (item: ComponentCatalogItem): ShelfNavigationLink => ({
	name: item.name,
	href: item.href,
	description: item.description
});

export function getShelfNavigation(href: string): ShelfNavigation | undefined {
	const currentPath = normalizeHref(href);
	for (const category of componentCategories) {
		const idx = category.components.findIndex(
			(item) => normalizeHref(item.href) === currentPath
		);
		if (idx === -1) continue;

		return {
			shelf: category.name,
			index: idx + 1,
			total: category.components.length,
			previous: idx > 0 ? toShelfNavigationLink(category.components[idx - 1]) : undefined,
			next:
				idx < category.components.length - 1
					? toShelfNavigationLink(category.components[idx + 1])
					: undefined
		};
	}
	return undefined;
}

export function themeSupportLabel(themeSupport: ComponentCatalogItem['themeSupport']): string {
	return themeSupport === 'dual' ? 'Light and dark mode' : 'Light mode';
}

/**
 * Derive the bulk of `<ComponentPageShell />` props from a catalog entry.
 *
 * Demo pages should spread the result, then add what only they know about
 * (tags, codeExplanation, sometimes a richer usage snippet, custom resources).
 *
 *   <ComponentPageShell
 *     {...shellPropsFromCatalog(category, item)}
 *     tags={['Svelte 5', 'Hover']}
 *     codeExplanation="..."
 *   >
 *     {#snippet demo()}…{/snippet}
 *     {#snippet api()}…{/snippet}
 *   </ComponentPageShell>
 *
 * Returns Pick<…> rather than the whole shell prop type so we don't import
 * a Svelte component into a plain TS module (which would force the catalog
 * to compile against the Svelte runtime).
 */
export interface CatalogShellProps {
	name: string;
	category: string;
	description: string;
	source: string;
	demoPath: string;
	dependencies: string[];
	packages: string[];
	files: string[];
	usageSnippet?: string;
	agentSteps: string[];
	install: string;
	resources: { label: string; href: string }[];
	codeFileName: string;
	/**
	 * Repo-relative path of the sibling .md doc. The HTML itself is rendered
	 * on the server (see `src/routes/+layout.server.ts`) and handed to
	 * ComponentPageShell through page data, so the catalog stays free of the
	 * markdown pipeline and every page ships only its own doc.
	 */
	docsPath?: string;
	/** Previous/next component links within the same catalog shelf. */
	shelfNavigation?: ShelfNavigation;
}

const REPO_BLOB = 'https://github.com/Jktfe/tfeSvelteTemplates/blob/main/';

const REPO_RAW = 'https://raw.githubusercontent.com/Jktfe/tfeSvelteTemplates/main/';

/** Commands that install a component when run from the root of someone's own project. */
export function installCommands(item: ComponentCatalogItem): string {
	const packages = item.dependencies.length ? [`bun add ${item.dependencies.join(' ')}`] : [];
	const downloads = [item.source, ...item.files].map(
		// Quoted because folders such as (protected) mean something else to a terminal.
		(file) => `curl -fsSL --create-dirs -o "${file}" "${REPO_RAW}${file}"`
	);
	return [...packages, ...downloads].join('\n');
}

export function shellPropsFromCatalog(
	category: ComponentCatalogCategory,
	item: ComponentCatalogItem
): CatalogShellProps {
	const sourceFile = item.source.split('/').pop() ?? item.source;
	const docsLabel = item.docs.split('/').pop() ?? item.docs;

	const resources: { label: string; href: string }[] = [
		{ label: `Source · ${sourceFile}`, href: REPO_BLOB + item.source }
	];
	for (const file of item.relatedFiles.slice(0, 2)) {
		const label = file.split('/').pop() ?? file;
		resources.push({ label, href: REPO_BLOB + file });
	}
	resources.push({ label: `Docs · ${docsLabel}`, href: REPO_BLOB + item.docs });

	return {
		name: item.name,
		category: category.name,
		description: item.description,
		source: item.source,
		demoPath: item.demo,
		dependencies: item.dependencies.length
			? item.dependencies
			: ['Svelte 5+', 'Zero external dependencies'],
		packages: item.dependencies,
		files: item.files,
		usageSnippet: item.usage,
		agentSteps: item.agentHint ? [item.agentHint] : [],
		install: installCommands(item),
		resources,
		codeFileName: sourceFile,
		docsPath: item.docs,
		shelfNavigation: getShelfNavigation(item.href)
	};
}

/**
 * Convenience for migrated demo pages: pass the slug, get back the matching
 * (category, item) pair plus the shell-prop bundle in one go.
 *
 *   const { props, item, category } = catalogShellPropsForSlug('/magiccard');
 */
export function catalogShellPropsForSlug(href: string):
	| { props: CatalogShellProps; item: ComponentCatalogItem; category: ComponentCatalogCategory }
	| undefined {
	const entry = getCatalogEntryByHref(href);
	if (!entry) return undefined;
	return {
		props: shellPropsFromCatalog(entry.category, entry.item),
		item: entry.item,
		category: entry.category
	};
}

/** Every component, by category, for the menu at the top of the site. */
export const menuLinks: NavItem[] = componentCategories.map((category) => ({
	label: category.name,
	links: category.components.map((item) => ({ label: item.name, href: item.href }))
}));
