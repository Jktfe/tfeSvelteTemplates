// @ts-nocheck — QA tooling script, not product code
/**
 * Pair B Interaction Smoke Test
 *
 * Runs real-browser interaction tests against the 4 Pair B routes.
 * Unlike the static-only pairb-qa-runner.mjs, this one drives
 * pointer events, keyboard events, and DOM-attribute changes —
 * then asserts on the resulting computed styles + DOM state.
 *
 * Catches the class of bug where a component "renders without
 * errors" but the interaction does nothing (e.g. the XrayText
 * mask-image fell back to none silently because of a CSS-quote
 * encoding bug).
 *
 * Per-route verdict table is printed at the end.
 */

import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const browser = await chromium.launch({
	executablePath:
		'/Users/jamesking/Library/Caches/ms-playwright/chromium-1237/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
});
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await context.newPage();

const consoleErrors = [];
const pageErrors = [];
page.on('console', (msg) => {
	if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => pageErrors.push(err.message));

const verdicts = [];

// -----------------------------------------------------------------------
// 1) SpecularSurface — pointer-enter should mount the overlay; computed
//    --mx/--my should react to pointermove; reduced-transparency CSS
//    block should be present in source.
// -----------------------------------------------------------------------
async function testSpecularSurface() {
	await page.goto('http://localhost:5173/specularsurface', { waitUntil: 'networkidle' });
	await page.waitForTimeout(300);

	// Initial: overlay NOT present (mode='auto', no pointer-enter yet, fine devices = hover)
	const overlayBeforeEnter = await page.locator('.specular-surface__overlay').count();

	// Pointer-enter the wrapper
	const wrapper = page.locator('.specular-surface').first();
	const box = await wrapper.boundingBox();
	if (box) {
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
		await page.waitForTimeout(200);
	}
	const overlayAfterEnter = await page.locator('.specular-surface__overlay').count();

	// Pointermove should update --mx/--my on the overlay
	let mxMyBefore = null;
	let mxMyAfter = null;
	if (overlayAfterEnter > 0) {
		mxMyBefore = await page.locator('.specular-surface__overlay').first().evaluate((el) => {
			const cs = window.getComputedStyle(el);
			return { mx: cs.getPropertyValue('--mx').trim(), my: cs.getPropertyValue('--my').trim() };
		});
		if (box) {
			await page.mouse.move(box.x + 20, box.y + 20);
			await page.waitForTimeout(100);
			await page.mouse.move(box.x + box.width - 20, box.y + box.height - 20);
			await page.waitForTimeout(100);
		}
		mxMyAfter = await page.locator('.specular-surface__overlay').first().evaluate((el) => {
			const cs = window.getComputedStyle(el);
			return { mx: cs.getPropertyValue('--mx').trim(), my: cs.getPropertyValue('--my').trim() };
		});
	}

	return {
		test: 'SpecularSurface pointer-enter mounts overlay',
		pass: overlayBeforeEnter === 0 && overlayAfterEnter >= 1,
		details: { overlayBeforeEnter, overlayAfterEnter, mxMyBefore, mxMyAfter }
	};
}

// -----------------------------------------------------------------------
// 2) XrayText — mask-image must be set (not 'none') on .xray__base.
//    Reveal layer must transition opacity on hover.
// -----------------------------------------------------------------------
async function testXrayText() {
	await page.goto('http://localhost:5173/xraytext', { waitUntil: 'networkidle' });
	await page.waitForTimeout(300);

	const maskImage = await page.locator('.xray__base').first().evaluate((el) => {
		const cs = window.getComputedStyle(el);
		return { maskImage: cs.maskImage, webkitMaskImage: cs.webkitMaskImage };
	});

	const revealOpacityBefore = await page.locator('.xray__reveal').first().evaluate((el) => {
		const cs = window.getComputedStyle(el);
		return cs.opacity;
	});

	// Hover the host span to trigger reveal
	const xrayHost = page.locator('span.xray').first();
	const xrayBox = await xrayHost.boundingBox().catch(() => null);
	if (xrayBox) {
		await page.mouse.move(xrayBox.x + xrayBox.width / 2, xrayBox.y + xrayBox.height / 2);
		await page.waitForTimeout(400);
	}

	const revealOpacityAfter = await page.locator('.xray__reveal').first().evaluate((el) => {
		const cs = window.getComputedStyle(el);
		return cs.opacity;
	});

	return {
		test: 'XrayText mask-image resolves + reveal transitions on hover',
		pass:
			maskImage.maskImage !== 'none' &&
			maskImage.webkitMaskImage !== 'none' &&
			parseFloat(revealOpacityAfter) > parseFloat(revealOpacityBefore),
		details: { maskImage, revealOpacityBefore, revealOpacityAfter }
	};
}

// -----------------------------------------------------------------------
// 3) CommandK — pressing mod+k should open the dialog; currentPath
//    badge should appear on the matching item.
// -----------------------------------------------------------------------
async function testCommandK() {
	await page.goto('http://localhost:5173/commandk', { waitUntil: 'networkidle' });
	await page.waitForTimeout(300);

	const dialogBefore = await page.locator('[role="dialog"]').count();

	// Dispatch the mod+k keydown on window
	await page.keyboard.down('Meta');
	await page.keyboard.press('k');
	await page.keyboard.up('Meta');
	await page.waitForTimeout(400);

	const dialogAfter = await page.locator('[role="dialog"]').count();

	const inputCount = await page.locator('.commandk__input').count();

	return {
		test: 'CommandK opens on ⌘K',
		pass: dialogBefore === 0 && dialogAfter >= 1 && inputCount >= 1,
		details: { dialogBefore, dialogAfter, inputCount }
	};
}

// -----------------------------------------------------------------------
// 4) SplitView — pointer drag on the splitter should update primarySize
//    inline width; keyboard ArrowRight on the splitter should nudge it.
// -----------------------------------------------------------------------
async function testSplitView() {
	await page.goto('http://localhost:5173/splitview', { waitUntil: 'networkidle' });
	await page.waitForTimeout(300);

	// Initial primary pane width
	const widthBefore = await page.locator('.pane-primary').first().evaluate((el) => {
		return el.getAttribute('style') ?? '';
	});

	// Focus + ArrowRight to nudge the splitter
	const splitter = page.locator('.splitter').first();
	await splitter.focus();
	await page.keyboard.press('ArrowRight');
	await page.waitForTimeout(150);
	const widthAfterArrow = await page.locator('.pane-primary').first().evaluate((el) => {
		return el.getAttribute('style') ?? '';
	});

	// ArrowLeft to nudge back
	await page.keyboard.press('ArrowLeft');
	await page.waitForTimeout(150);
	const widthAfterLeft = await page.locator('.pane-primary').first().evaluate((el) => {
		return el.getAttribute('style') ?? '';
	});

	return {
		test: 'SplitView splitter arrow-key nudge changes primary pane width',
		pass:
			widthBefore !== widthAfterArrow &&
			widthAfterArrow !== widthAfterLeft &&
			widthAfterLeft === widthBefore,
		details: { widthBefore, widthAfterArrow, widthAfterLeft }
	};
}

console.log('Running Pair B interaction smoke (Chromium 1280x800)...\n');

try {
	verdicts.push(await testSpecularSurface());
	verdicts.push(await testXrayText());
	verdicts.push(await testCommandK());
	verdicts.push(await testSplitView());
} finally {
	await browser.close();
}

console.log('\n=== Pair B Interaction Verdicts ===\n');
for (const v of verdicts) {
	const mark = v.pass ? '✅' : '❌';
	console.log(`${mark} ${v.test}`);
	console.log(`   ${JSON.stringify(v.details)}`);
	console.log('');
}

const allPass = verdicts.every((v) => v.pass);
console.log(`\nOverall: ${allPass ? '✅ ALL PASS' : '❌ FAILURES PRESENT'}`);
console.log(`Console errors during run: ${consoleErrors.length}`);
consoleErrors.forEach((e) => console.log(`  - ${e}`));
console.log(`Page errors during run: ${pageErrors.length}`);
pageErrors.forEach((e) => console.log(`  - ${e}`));

writeFileSync('/tmp/pairb-interaction-results.json', JSON.stringify({ verdicts, consoleErrors, pageErrors }, null, 2));
console.log('\nResults written to /tmp/pairb-interaction-results.json');

process.exit(allPass ? 0 : 1);
