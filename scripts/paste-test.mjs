#!/usr/bin/env bun
/**
 * PASTE TEST — does a component work when someone follows only its page?
 *
 * This is the "fresh app" check from the Gold plan. A visitor to the site
 * copies the component file and the usage snippet, pastes both into a brand
 * new SvelteKit app, and expects it to work. This script does exactly that
 * (and only that) in a throwaway app, so the result is honest: if it fails,
 * the page needs to tell the visitor about the extra step.
 *
 * What it does, in order:
 *   1. Reads the component's catalogue entry (source file, usage snippet,
 *      npm dependencies) by loading src/lib/componentCatalog.ts itself, so
 *      the snippet tested is exactly the one the demo page shows.
 *   2. Scaffolds a fresh SvelteKit app with the official `sv create` CLI —
 *      the same experience a visitor has, on today's versions.
 *   3. Copies the component's source file to src/lib/components/<Name>.svelte,
 *      unmodified.
 *   4. Writes the usage snippet to src/routes/+page.svelte, verbatim.
 *   5. Installs the dependencies the page lists (if any), and copies any
 *      `static/` files the page's install prompt lists (sample pictures).
 *   6. Runs `svelte-check` and `vite build` in the fresh app.
 *   7. Serves the built app and opens it in headless Chromium at 1280px and
 *      320px, failing on a page or console error, a missing local file, an
 *      empty page or sideways scrolling at 320px. (An outside address that
 *      fails to load is only a warning: that is the visitor's network.)
 *
 * Usage:
 *   bun scripts/paste-test.mjs <ComponentName | /route> [options]
 *
 * Options:
 *   --lib-style keep|hash|dollar
 *                          DIAGNOSTIC ONLY. "keep" (default) pastes the
 *                          snippet and the component exactly as a visitor
 *                          would, and is the only run that counts as a pass.
 *                          "hash" rewrites `$lib/` to `#lib/` first (what a
 *                          fresh app needs on SvelteKit 3+); "dollar" does the
 *                          reverse. A run with either is labelled as a
 *                          diagnostic so it cannot be mistaken for a pass.
 *   --pull-libs           DIAGNOSTIC ONLY. Also copy any `$lib/...` files the
 *                          component imports, to see whether everything *else*
 *                          works. Labelled as a diagnostic for the same reason.
 *   --keep                Keep the fresh app on disk to look at (path printed).
 *   --skip-install        Do not run `bun install` in the fresh app (it must
 *                          already have node_modules — useful when re-running
 *                          with --keep).
 *   --skip-open           Do not open the built page (step 7).
 *   --verbose             Print the full check/build output instead of a tail.
 *
 * Exit code: 0 when check, build and the open page all pass on a verbatim run;
 *            1 when any fails; 3 for a diagnostic run that passed (so a gate
 *            cannot read it as a pass by mistake).
 */

// @ts-check
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const BLANK_PNG =
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

/**
 * The shape of a catalogue entry this script reads (a subset of the real type).
 * @typedef {Object} PasteCatalogItem
 * @property {string} name
 * @property {string} href
 * @property {string} source
 * @property {string} demo
 * @property {string} usage
 * @property {string[]} dependencies
 * @property {string[]} relatedFiles
 * @property {string[]} [files]
 */

const { values: flags, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		'lib-style': { type: 'string', default: 'keep' },
		'pull-libs': { type: 'boolean', default: false },
		keep: { type: 'boolean', default: false },
		'skip-install': { type: 'boolean', default: false },
		'skip-open': { type: 'boolean', default: false },
		verbose: { type: 'boolean', default: false },
		root: { type: 'string', default: process.cwd() }
	}
});

const wanted = positionals[0];
// Entries that are whole pages rather than pasteable components: they sign
// the visitor in through Better Auth, which no fresh app has, and read what
// only this site's root layout supplies. Their pages say so, so the test
// reports them instead of failing.
const NEEDS_AUTH = new Set(['Dashboard', 'Profile', 'Auth Demo']);
if (!wanted) {
	console.error('Usage: bun scripts/paste-test.mjs <ComponentName | /route> [--keep] [--verbose]');
	process.exit(2);
}

const repoRoot = resolve(flags.root);

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const log = (line = '') => console.log(line);
const hr = (char = '─', width = 64) => log(char.repeat(width));

/**
 * Run a command, capturing stdout+stderr as one string. Never throws.
 * @param {string} command
 * @param {string[]} args
 * @param {string} cwd
 * @param {import('node:child_process').SpawnSyncOptions} [opts]
 * @returns {{ code: number, output: string }}
 */
function run(command, args, cwd, opts = {}) {
	const result = spawnSync(command, args, {
		...opts,
		cwd,
		encoding: 'utf8',
		shell: false,
		env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1', CI: '1' }
	});
	const stdout = (result.stdout ?? '').toString();
	const stderr = (result.stderr ?? '').toString();
	return { code: result.status ?? 1, output: stdout + stderr };
}

/** @param {string} text @param {number} [lines] @returns {string} */
function tailOf(text, lines = 12) {
	const all = text
		.split('\n')
		.filter((line) => line.trim() !== '' && !/^\s+at\s/.test(line));
	return all.slice(-lines).join('\n');
}

/** Names match loosely: "card stack", "CardStack" and "/cardstack" find the same entry. */
/** @param {string} s @returns {string} */
const loose = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

// ---------------------------------------------------------------------------
// 1. Read the resolved catalogue entry — by loading the catalogue itself,
//    so there is no second parsing of its source to drift out of step
// ---------------------------------------------------------------------------

const catalogPath = join(repoRoot, 'src/lib/componentCatalog.ts');
if (!existsSync(catalogPath)) {
	console.error(`✗ Catalogue not found at ${catalogPath}`);
	process.exit(2);
}

/** One row of the catalogue: the item plus the shelf it sits on. */
/** @typedef {{ category: unknown, item: PasteCatalogItem }} PasteCatalogEntry */

// Loaded at run time rather than imported, so type checking of this script
// does not depend on how the catalogue file is resolved.
/** @type {{ componentCatalogEntries: PasteCatalogEntry[] }} */
const catalogModule = await import(catalogPath);
const entries = Array.isArray(catalogModule.componentCatalogEntries) ? catalogModule.componentCatalogEntries : [];

let item = /** @type {PasteCatalogItem | null} */ (
	entries.map((e) => e.item).find((i) => loose(i.href) === loose(wanted) || loose(i.name) === loose(wanted)) ?? null
);
if (!item) {
	console.error(`✗ No catalogue entry for "${wanted}"`);
	process.exit(2);
}
// Matched on the resolved entry, so "Dashboard" and "/dashboard" agree.
if (NEEDS_AUTH.has(item.name) || NEEDS_AUTH.has(loose(item.href))) {
	console.log(`- PASTE TEST SKIPPED — ${item.name} is a protected page that needs Better Auth (its page says so)`);
	process.exit(0);
}

const componentFile = item.source;
const demoPage = item.demo;
const snippet = item.usage;
// The page lists dependencies as free text ("Svelte 5", "Zero external
// dependencies"). Only real npm package names are installed, optionally
// with a version a component was built against ("layerchart@^1.0.12").
const npmName = /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*(?:@[\w.^~*<>=-]+)?$/;
const dependencies = item.dependencies.filter((d) => npmName.test(d));

// A page that still carries its own snippet would show a visitor something
// different from the catalogue. That is worth knowing about, so it is reported.
let pageHasOwnSnippet = false;
const pagePath = join(repoRoot, demoPage);
if (demoPage && existsSync(pagePath) && /const\s+usageSnippet\s*=/.test(readFileSync(pagePath, 'utf8'))) {
	pageHasOwnSnippet = true;
}

// ---------------------------------------------------------------------------
// Report header
// ---------------------------------------------------------------------------

const libStyle = flags['lib-style'];
if (!['keep', 'hash', 'dollar'].includes(libStyle)) {
	console.error(`✗ --lib-style must be keep, hash or dollar, got "${libStyle}"`);
	process.exit(2);
}
const diagnostic = libStyle !== 'keep' || flags['pull-libs'] || flags['skip-open'];
const diagnosticReasons = [];
if (libStyle !== 'keep') diagnosticReasons.push(`--lib-style ${libStyle} rewrote imports`);
if (flags['pull-libs']) diagnosticReasons.push('--pull-libs copied extra files');
if (flags['skip-open']) diagnosticReasons.push('--skip-open did not open the built page');

log();
hr('═');
log(` PASTE TEST · ${item.name}${diagnostic ? '  ·  DIAGNOSTIC RUN' : ''}`);
hr('═');
log(` component file   ${componentFile}`);
log(` demo page        ${demoPage}${pageHasOwnSnippet ? '  (⚠ page keeps its own snippet — the catalogue is the single source)' : ''}`);
log(` snippet source   catalogue (${snippet.length} chars)`);
log(` dependencies     ${dependencies.length ? dependencies.join(', ') : 'none listed'}`);
if (diagnostic) {
	log(` ⚠ DIAGNOSTIC ONLY — ${diagnosticReasons.join('; ')}. This run cannot count as a paste-test pass.`);
}

// ---------------------------------------------------------------------------
// 2. Scaffold a fresh SvelteKit app, exactly as a visitor would today
// ---------------------------------------------------------------------------

const appDir = join('/tmp', `tfe-paste-${loose(item.href)}-${Date.now()}`);
if (existsSync(appDir)) rmSync(appDir, { recursive: true, force: true });
mkdirSync(dirname(appDir), { recursive: true });

const t0 = Date.now();
log();
log('→ Scaffolding a fresh SvelteKit app (sv create, minimal template, TypeScript)…');
const scaffold = run('npx', ['-y', 'sv@latest', 'create', appDir, '--template', 'minimal', '--types', 'ts', '--no-add-ons', '--no-install', '--package-manager', 'bun'], '/tmp');
if (scaffold.code !== 0 || !existsSync(join(appDir, 'package.json'))) {
	console.error(`✗ sv create failed:\n${tailOf(scaffold.output, 20)}`);
	process.exit(1);
}
if (!flags['skip-install']) {
	log("→ Installing the fresh app's own dependencies (bun install)…");
	const install = run('bun', ['install'], appDir);
	if (install.code !== 0) {
		console.error(`✗ bun install failed in the fresh app:\n${tailOf(install.output, 20)}`);
		if (!flags.keep) rmSync(appDir, { recursive: true, force: true });
		process.exit(1);
	}
}

// ---------------------------------------------------------------------------
// 3. Copy the component (+, as a diagnostic, the $lib files it leans on)
// ---------------------------------------------------------------------------

const componentSrc = join(repoRoot, componentFile);
// Pictures the page's install prompt tells a visitor to copy (the catalogue's
// `files` list). Only listed files are copied: one missing from the list must
// still show up as missing.
const staticFiles = (item.files ?? []).filter((file) => file.startsWith('static/'));
const missingStaticFiles = staticFiles.filter((file) => !existsSync(join(repoRoot, file)));
if (missingStaticFiles.length) {
	console.error(`✗ the catalogue lists files the repository does not have:\n${missingStaticFiles.map((f) => `   ${f}`).join('\n')}`);
	if (!flags.keep) rmSync(appDir, { recursive: true, force: true });
	process.exit(1);
}

if (!existsSync(componentSrc)) {
	console.error(`✗ Component file not found: ${componentSrc}`);
	if (!flags.keep) rmSync(appDir, { recursive: true, force: true });
	process.exit(2);
}

/** Apply --lib-style to a file's contents; `keep` returns the bytes untouched. */
/** @param {string} text @returns {string} */
function withLibStyle(text) {
	if (libStyle === 'hash') return text.replaceAll('$lib/', '#lib/');
	if (libStyle === 'dollar') return text.replaceAll('#lib/', '$lib/');
	return text;
}

const componentSource = readFileSync(componentSrc, 'utf8');
const destComponents = join(appDir, 'src/lib/components');
mkdirSync(destComponents, { recursive: true });
// A component that lives in its own folder (forms/…) keeps that
// folder in the fresh app, so the snippet's import path stays valid.
const componentDest = join(destComponents, relative(join(repoRoot, 'src/lib/components'), componentSrc));
mkdirSync(dirname(componentDest), { recursive: true });
writeFileSync(componentDest, withLibStyle(componentSource));

/** Every `$lib/...` path a file imports (type or runtime). */
/** @param {string} source @returns {string[]} */
function libImports(source) {
	const out = [];
	const re = /from\s+['"](\$lib\/[^'"]+)['"]/g;
	let m;
	while ((m = re.exec(source))) out.push(m[1]);
	return [...new Set(out)];
}

const libDeps = libImports(componentSource);
const extraFiles = [];

// Some components bring a folder of their own: a relative import such as
// './forms/TextField.svelte' is a file a visitor must copy alongside the
// component, so the test copies it too (and anything that file imports the
// same way), and says so. The page must list these files as "copy this too".
/** Relative imports inside the component's own folder ('./forms/TextField.svelte' or an extensionless './types', tried as .ts). */
/** @param {string} source @returns {string[]} */
function siblingImports(source) {
	const out = [];
	const re = /from\s+['"](\.\.?\/[^'"]+)['"]/g;
	let m;
	while ((m = re.exec(source))) out.push(m[1]);
	return [...new Set(out)];
}
/** @type {string[]} */
const siblingFiles = [];
{
	const queue = siblingImports(componentSource).map((rel) => ({ rel, from: dirname(componentSrc) }));
	while (queue.length) {
		const { rel, from } = /** @type {{ rel: string, from: string }} */ (queue.shift());
		const base = join(from, rel);
		const found = [base, `${base}.ts`, `${base}.svelte`, join(base, 'index.ts')].find((p) =>
			existsSync(p) && statSync(p).isFile()
		);
		if (!found || !found.startsWith(join(repoRoot, 'src/lib'))) {
			extraFiles.push(`${rel}  (NOT FOUND under src/lib — the import may be broken)`);
			continue;
		}
		if (siblingFiles.includes(found)) continue;
		siblingFiles.push(found);
		// Counted as an extra file too, so the summary below lists every file a
		// visitor must copy, not only the $lib ones.
		extraFiles.push(found.slice(repoRoot.length + 1));
		// A file that lives elsewhere under src/lib (../../utils/markdown, say)
		// keeps its place there, so the relative import still resolves.
		const libRoot = join(repoRoot, 'src/lib/');
		const target = found.startsWith(libRoot + 'components/')
			? join(destComponents, found.slice(join(repoRoot, 'src/lib/components/').length))
			: join(appDir, 'src/lib', found.slice(libRoot.length));
		mkdirSync(dirname(target), { recursive: true });
		writeFileSync(target, withLibStyle(readFileSync(found, 'utf8')));
		for (const next of siblingImports(readFileSync(found, 'utf8'))) queue.push({ rel: next, from: dirname(found) });
	}
}
if (siblingFiles.length) {
	log(`  sibling files copied too (the page must list them as "copy this too"):`);
	for (const f of siblingFiles) log(`    ${f.slice(join(repoRoot, 'src/lib/components/').length)}`);
}

// A snippet may import more than the entry's own file (a family such as
// forms/TextField.svelte next to FormField.svelte). Those are component files
// too, so they are copied with their relative siblings, exactly as a visitor
// would who follows the page's file list.
{
	const re = /from\s+['"][#$]lib\/components\/([^'"]+)['"]/g;
	const queue = [];
	let m;
	while ((m = re.exec(snippet))) {
		const found = [join(repoRoot, 'src/lib/components', m[1]), join(repoRoot, 'src/lib/components', `${m[1]}.ts`)].find((p) =>
			existsSync(p) && statSync(p).isFile()
		);
		if (found) queue.push({ rel: basename(m[1]), from: dirname(found) });
	}
	while (queue.length) {
		const { rel, from } = /** @type {{ rel: string, from: string }} */ (queue.shift());
		const base = join(from, rel);
		const found = [base, `${base}.ts`, `${base}.svelte`].find((p) => existsSync(p) && statSync(p).isFile());
		// The entry's own file is already copied; it is not an extra.
		if (!found || found === componentSrc) continue;
		const relToComponents = found.slice(join(repoRoot, 'src/lib/components/').length);
		if (siblingFiles.includes(found)) continue;
		siblingFiles.push(found);
		if (!extraFiles.includes(found.slice(repoRoot.length + 1))) extraFiles.push(found.slice(repoRoot.length + 1));
		const target = join(destComponents, relToComponents);
		mkdirSync(dirname(target), { recursive: true });
		writeFileSync(target, withLibStyle(readFileSync(found, 'utf8')));
		for (const next of siblingImports(readFileSync(found, 'utf8'))) queue.push({ rel: next, from: dirname(found) });
	}
}

if (flags['pull-libs'] && libDeps.length) {
	const queue = [...libDeps];
	while (queue.length) {
		const dep = /** @type {string} */ (queue.shift());
		// `$lib/utils` may be a folder (src/lib/utils/index.ts) or a file (utils.ts).
		const candidates = [dep, `${dep}.ts`, `${dep}.svelte`, `${dep}.js`, `${dep}/index.ts`].map((p) =>
			join(repoRoot, 'src/lib', p.replace('$lib/', ''))
		);
		const found = /** @type {string | undefined} */ (candidates.find((p) => existsSync(p) && statSync(p).isFile()));
		if (!found) {
			extraFiles.push(`${dep}  (NOT FOUND in repo — the import may be broken)`);
			continue;
		}
		const rel = found.slice(join(repoRoot, 'src/lib/').length);
		extraFiles.push(`$lib/${rel}`);
		const target = join(appDir, 'src/lib', rel);
		mkdirSync(dirname(target), { recursive: true });
		writeFileSync(target, withLibStyle(readFileSync(found, 'utf8')));
		for (const next of libImports(readFileSync(found, 'utf8'))) if (!queue.includes(next) && !libDeps.includes(next)) queue.push(next);
	}
}

for (const file of staticFiles) {
	mkdirSync(dirname(join(appDir, file)), { recursive: true });
	copyFileSync(join(repoRoot, file), join(appDir, file));
}
if (staticFiles.length) log(`  sample files:   ${staticFiles.length} copied from static/ as the page's install prompt lists them`);
if (libDeps.length) {
	log(`  component imports from $lib: ${libDeps.join(', ')}`);
	if (!flags['pull-libs']) log('  (not copied — the strict test; a visitor would not know to)');
} else {
	log('  component imports from $lib: none — self-contained ✓');
}
if (libDeps.length && !flags['pull-libs']) {
	log('  → run again with --pull-libs to see whether everything else works once those are copied (diagnostic)');
}

// ---------------------------------------------------------------------------
// 4. Write the usage snippet as the page, verbatim unless --lib-style says otherwise
// ---------------------------------------------------------------------------

let pageCode = snippet;
if (libStyle === 'hash') pageCode = pageCode.replaceAll('$lib/', '#lib/');
if (libStyle === 'dollar') pageCode = pageCode.replaceAll('#lib/', '$lib/');
mkdirSync(join(appDir, 'src/routes'), { recursive: true });
writeFileSync(join(appDir, 'src/routes/+page.svelte'), pageCode);

// ---------------------------------------------------------------------------
// 5. Install the listed dependencies
// ---------------------------------------------------------------------------

if (dependencies.length) {
	log(`→ Installing listed dependencies: ${dependencies.join(' ')}…`);
	const add = run('bun', ['add', ...dependencies], appDir);
	if (add.code !== 0) {
		console.error(`✗ bun add failed:\n${tailOf(add.output, 20)}`);
		if (!flags.keep) rmSync(appDir, { recursive: true, force: true });
		process.exit(1);
	}
}

// ---------------------------------------------------------------------------
// 6. Check and build
// ---------------------------------------------------------------------------

// The scaffold gives ranges. Report what the build actually uses after bun add.
/** @param {string} name */
function installedVersion(name) {
	const manifest = join(appDir, 'node_modules', name, 'package.json');
	return existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')).version : 'missing';
}

log(`  fresh app: SvelteKit ${installedVersion('@sveltejs/kit')}, Svelte ${installedVersion('svelte')}, Vite ${installedVersion('vite')}`);
log();
log('→ bun run check (svelte-check)');
const check = run('bun', ['run', 'check'], appDir);
// svelte-check says "0 errors and 5 warnings" to a person, and "0 ERRORS 5 WARNINGS" when an AI assistant runs it.
const checkWarnings = Number(/\d+ errors? (?:and )?(\d+) warnings?/i.exec(check.output)?.[1] ?? NaN);
log(`  ${check.code === 0 ? `✓ check passed${Number.isNaN(checkWarnings) ? '' : ` (${checkWarnings} warning${checkWarnings === 1 ? '' : 's'})`}` : '✗ check FAILED'}`);
log('→ bun run build (vite build)');
const build = run('bun', ['run', 'build'], appDir);
log(`  ${build.code === 0 ? '✓ build passed' : '✗ build FAILED'}`);

// ---------------------------------------------------------------------------
// 7. Open the built page
// ---------------------------------------------------------------------------
// A clean check and build prove the example compiles, not that it works: a
// component can build and still render nothing, or throw at runtime. So the
// built app is served and opened in headless Chromium at a desktop and a phone
// width, and the page is judged the way a visitor would see it.
// Problems with the visitor's own network (an outside image that never
// arrives) are reported but do not fail the run.

/**
 * Serve the built app and open it at both widths.
 * @param {string} dir the fresh app
 * @param {number[]} widths viewport widths to open the page at
 * @returns {Promise<{ ok: boolean, problems: string[], warnings: string[] }>}
 */
async function openBuiltPage(dir, widths) {
	/** @type {string[]} */
	const problems = [];
	/** @type {string[]} */
	const warnings = [];
	/** @param {string} url */
	const isLocal = (url) => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(url);

	/** @type {import('playwright').Browser | undefined} */
	let browser;
	// Port 0 lets the OS pick a free one, so two runs never collide.
	const server = spawn('bun', ['x', 'vite', 'preview', '--port', '0', '--strictPort'], { cwd: dir, stdio: ['ignore', 'pipe', 'pipe'] });
	previewServer = server;
	try {
		const origin = await new Promise((resolve, reject) => {
			const timer = setTimeout(() => reject(new Error('the preview server did not start in time')), 20_000);
			server.stdout.on('data', (chunk) => {
				const found = /http:\/\/localhost:(\d+)\//.exec(String(chunk));
				if (found) { clearTimeout(timer); resolve(`http://localhost:${found[1]}`); }
			});
			server.on('exit', (code) => { clearTimeout(timer); reject(new Error(`the preview server exited early (code ${code})`)); });
		});

		const { chromium } = await import('playwright');
		browser = await chromium.launch();
		const context = await browser.newContext();
		// OpenStreetMap's map pictures come from volunteers. We test maps often, so they get a blank one.
		await context.route(/tile\.openstreetmap\.org/, (route) =>
			route.fulfill({ contentType: 'image/png', body: Buffer.from(BLANK_PNG, 'base64') })
		);
		for (const width of widths) {
			const page = await context.newPage();
			await page.setViewportSize({ width, height: 900 });
			const errors = [];
			page.on('pageerror', (error) => errors.push(`the page threw "${error.message.split('\n')[0]}"`));
			page.on('console', (message) => {
				if (message.type() !== 'error') return;
				const text = message.text();
				// The browser's own "Failed to load resource" lines repeat what the
				// response and request handlers below already report, with the address.
				if (text.startsWith('Failed to load resource')) return;
				errors.push(`the console logged "${text.split('\n')[0]}"`);
			});
			page.on('response', (response) => {
				if (response.status() < 400) return;
				const url = response.url();
				if (isLocal(url)) {
					// Browsers ask for /favicon.ico when a page names no icon; that absence is not the component's.
					if (!url.endsWith('/favicon.ico')) errors.push(`the local file ${new URL(url).pathname} was not found (${response.status()})`);
				} else {
					warnings.push(`at ${width}px: the outside address ${url} answered ${response.status()}`);
				}
			});
			page.on('requestfailed', (request) => {
				const url = request.url();
				// A browser gives up on an audio or video request it no longer needs (it has read enough to
				// play); that is routine, not a missing file. A real 404 is caught by the response handler above.
				if (request.resourceType() === 'media' && /ERR_ABORTED/.test(request.failure()?.errorText ?? '')) return;
				if (isLocal(url)) errors.push(`the local file ${new URL(url).pathname} did not load`);
				else warnings.push(`at ${width}px: the outside address ${url} did not load`);
			});

			await page.goto(`${origin}/`, { waitUntil: 'load', timeout: 15_000 });
			// Give onMount-driven rendering and fonts a moment to settle.
			await page.waitForTimeout(750);
			// Anything rendered and not transparent or hidden counts as content; a 1px box (the template's wrapper) does not.
			// Both looks ask the same two questions, so a late arrival is judged on its own width.
			const look = () =>
				page.evaluate(() => ({
					drawn: [...document.body.querySelectorAll('*')].some(
						(el) =>
							el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
							el.getBoundingClientRect().width > 1 &&
							el.getBoundingClientRect().height > 1 &&
							(el.children.length === 0 ||
								['IMG', 'SVG', 'CANVAS', 'VIDEO'].includes(el.tagName.toUpperCase()) ||
								// Words count even when something else, such as a hidden picture, sits beside them.
								[...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()))
					),
					sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth
				}));
			const first = await look();
			// An entrance animation can start from nothing, and a component can arrive late and be wide: look again before deciding.
			await page.waitForTimeout(1500);
			const second = await look();
			if (!second.drawn) errors.push('nothing is visible on the page');
			// Sideways scrolling counts at either look: something too wide at first and then settled is still a jolt for a visitor.
			const sideways = Math.max(first.sideways, second.sideways);
			if (sideways > 1) errors.push(`the page scrolls sideways by ${sideways}px`);
			await page.close();
			for (const error of errors) problems.push(`${error} at ${width}px`);
		}
	} catch (error) {
		problems.push(`the page could not be opened: ${error instanceof Error ? error.message.split('\n')[0] : String(error)}`);
	} finally {
		previewServer = undefined;
		if (browser) await browser.close().catch(() => {});
		server.kill('SIGTERM');
	}
	// A component that asks for the same missing file many times needs one line, not ten.
	return { ok: problems.length === 0, problems: [...new Set(problems)], warnings: [...new Set(warnings)] };
}

/** The preview server of the run in progress, so Ctrl+C can stop it too. @type {import('node:child_process').ChildProcess | undefined} */
let previewServer;
process.on('SIGINT', () => { previewServer?.kill('SIGTERM'); process.exit(130); });

if (!flags['skip-open'] && build.code === 0) log('→ Opening the built page (headless Chromium, 1280px and 320px)');
/** @type {{ ok: boolean, problems: string[], warnings: string[], skipped?: boolean }} */
const pageCheck =
	flags['skip-open']
		? { ok: true, problems: [], warnings: [], skipped: true }
		: build.code === 0
			? await openBuiltPage(appDir, [1280, 320])
			: { ok: false, problems: [], warnings: [], skipped: true };
if (pageCheck.skipped) log(flags['skip-open'] ? '  (not opened: --skip-open, a diagnostic run)' : '  (not opened: the build failed)');
else if (pageCheck.ok) log('  ✓ the page opens cleanly at 1280px and 320px');
for (const problem of pageCheck.problems) log(`  ✗ ${problem}`);
for (const warning of pageCheck.warnings) log(`  ⚠ ${warning}`);

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

const ok = check.code === 0 && build.code === 0 && pageCheck.ok;
const passed = ok && !diagnostic;
const elapsed = ((Date.now() - t0) / 1000).toFixed(1);

log();
hr(passed ? '═' : '─');
if (diagnostic) {
	log(` DIAGNOSTIC RUN — check and build ${ok ? 'passed' : 'FAILED'} after ${diagnosticReasons.join('; ')}.`);
	log(' This is not a paste-test pass: the page does not tell a visitor to do these things.');
} else if (ok) {
	log(` ✓ PASTE TEST PASSED — ${item.name} builds and opens cleanly in a fresh SvelteKit app, copied and pasted exactly as the page shows`);
} else {
	log(` ✗ PASTE TEST FAILED — ${item.name} does not work as the page tells a visitor to use it`);
}
hr(passed ? '═' : '─');
log(` What a visitor must do beyond "copy the file and paste the snippet":`);
const listedFiles = [...extraFiles, ...staticFiles];
log(`   extra files:   ${listedFiles.length ? `${listedFiles.length} (copy these too)` : libDeps.length ? `${libDeps.length} $lib file(s) the component imports (see above)` : 'none'}`);
for (const f of listedFiles) log(`      ${f}`);
log(`   extra packages:${dependencies.length ? ' ' + dependencies.join(', ') : ' none'}`);
const usesDollarLib = /^\s*import\b[^;]*from\s+['"]\$lib\//m.test(snippet) || libDeps.length > 0;
log(`   import style:  ${usesDollarLib ? '$lib in an import (legacy on SvelteKit 3+; a fresh app needs #lib)' : '#lib or relative (works on a fresh app)'}`);
log(`   time:          ${elapsed}s`);

/** @param {string} label @param {{ code: number, output: string }} result */
const showOutput = (label, result) => {
	log();
	log(`--- ${label} (exit ${result.code}) ---`);
	log(flags.verbose ? result.output : tailOf(result.output, 25));
};

// Say what each warning is, or finding out means running the whole test again.
if (check.code === 0 && checkWarnings > 0) showOutput('svelte-check warnings', check);

if (!ok) {
	if (check.code !== 0) showOutput('svelte-check output', check);
	if (build.code !== 0) showOutput('vite build output', build);

	// The most useful diagnosis: a $lib import that a fresh app cannot resolve.
	const combined = check.output + build.output;
	if (combined.includes('module_removed_lib') || usesDollarLib) {
		log();
		log('  Likely cause: the snippet or the component imports from `$lib/`.');
		log('  SvelteKit 3 removed `$lib`; fresh apps use `#lib/` (declared in package.json "imports").');
		log('  Either the page must say so, or the code must use `#lib/`.');
	}
	if (libDeps.length && !flags['pull-libs']) {
		log(`  The component also imports ${libDeps.length} file(s) from $lib, which were not copied.`);
	}
}

if (flags.keep) {
	log();
	log(` Fresh app kept at: ${appDir}`);
} else {
	rmSync(appDir, { recursive: true, force: true });
}
log();
process.exit(!ok ? 1 : diagnostic ? 3 : 0);
