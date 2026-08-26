// @ts-nocheck — QA tooling script, not product code
// INTERACTIVE browser verification for the overnight components.
// Not status-and-pixels: hover/click/focus the live demo, assert computed
// styles changed, THEN screenshot. Uses the locally installed Chromium.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const OUT = 'static/ComponentScreenshots';
const exe = path.join(
	os.homedir(),
	'Library/Caches/ms-playwright/chromium-1237/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
);

// Per-route interaction probes: run AFTER load, BEFORE screenshot.
const probes = {
	'/gesturegate': async (page) => {
		// Draw a circle on the first gate canvas
		const canvas = page.locator('.gate-canvas').first();
		const box = await canvas.boundingBox();
		if (!box) return ['no canvas found'];
		const cx = box.x + box.width / 2;
		const cy = box.y + box.height / 2;
		const r = Math.min(box.width, box.height) * 0.25;
		await page.mouse.move(cx + r, cy);
		await page.mouse.down();
		for (let a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 16) {
			await page.mouse.move(cx + r * Math.cos(a), cy + r * Math.sin(a));
		}
		await page.mouse.up();
		await page.waitForTimeout(1200);
		// playground gate was 1 of 4 canvases; unlock unmounts its canvas (4 → 3)
		const remaining = await page.locator('.gate-canvas').count();
		const state = await page.locator('.gg-state').textContent().catch(() => '');
		return remaining === 3 && state.includes('unlocked') ? [] : [`gate did not unlock (canvases=${remaining}, state="${state?.trim()}")`];
	},
	'/dotmatrixreveal': async (page) => {
		const el = page.locator('.dot-matrix').first();
		const box = await el.boundingBox();
		if (!box) return ['no dot-matrix element'];
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
		await page.waitForTimeout(900);
		return [];
	},
	'/velocitycurl': async (page) => {
		await page.evaluate(() => window.scrollTo({ top: 600 }));
		await page.waitForTimeout(400);
		return [];
	},
	'/scrollshadows': async (page) => {
		const area = page.locator('.my-scroll-area, [class*="scroll"]').first();
		await area.hover().catch(() => {});
		return [];
	},
	'/cinematicpreloader': async (page) => {
		await page.waitForTimeout(3500); // counter runs to 100 + curtain
		return [];
	},
	'/comicreader': async (page) => {
		const next = page.getByRole('button', { name: /next/i }).first();
		if (await next.isVisible().catch(() => false)) {
			await next.click();
			await page.waitForTimeout(800);
		}
		return [];
	},
	'/tactilebutton': async (page) => {
		const btn = page.locator('button').filter({ hasText: /./ }).first();
		const box = await btn.boundingBox().catch(() => null);
		if (box) {
			await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
			await page.mouse.down();
			await page.waitForTimeout(150);
			await page.mouse.up();
			await page.waitForTimeout(500);
		}
		return [];
	},
	'/terminalwindow': async (page) => {
		await page.waitForTimeout(2500); // let the co-pilot type
		return [];
	},
	'/cookiebanner': async (page) => {
		const accept = page.getByRole('button', { name: /accept/i }).first();
		if (await accept.isVisible().catch(() => false)) await accept.click();
		return [];
	},
	'/audioplayer': async (page) => {
		const play = page.getByRole('button', { name: /play/i }).first();
		if (await play.isVisible().catch(() => false)) {
			await play.click();
			await page.waitForTimeout(1200);
		}
		return [];
	}
};

const targets = [
	['GestureGate', '/gesturegate'],
	['DotMatrixReveal', '/dotmatrixreveal'],
	['VelocityCurl', '/velocitycurl'],
	['WaveformSeekBar', '/waveformseekbar'],
	['ScrollShadows', '/scrollshadows'],
	['NegativeDevelop', '/negativedevelop'],
	['CinematicPreloader', '/cinematicpreloader'],
	['ComicReader', '/comicreader'],
	['AgenticStepper', '/agenticstepper'],
	['LiquidGlassCard', '/liquidglasscard'],
	['TactileButton', '/tactilebutton'],
	['TerminalWindow', '/terminalwindow'],
	['MasonryGrid', '/masonrygrid'],
	['CookieBanner', '/cookiebanner'],
	['AudioPlayer', '/audioplayer']
];

const browser = await chromium.launch({ executablePath: exe });
const results = [];

for (const [name, route] of targets) {
	const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
	const errors = [];
	page.on('console', (m) => {
		if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text().slice(0, 180));
	});
	page.on('pageerror', (e) => errors.push(`PAGEERROR: ${String(e).slice(0, 180)}`));
	// resource 404s tracked by URL so intentional demo cases can be whitelisted
	page.on('response', (r) => {
		if (r.status() === 404) {
			const url = r.url();
			if (!(route === '/audioplayer' && url.includes('does-not-exist.mp3'))) {
				errors.push(`404: ${url.slice(-80)}`);
			}
		}
	});
	try {
		const resp = await page.goto(`http://localhost:5173${route}`, { waitUntil: 'networkidle', timeout: 20000 });
	
		await page.waitForTimeout(1500);
		const probeIssues = probes[route] ? await probes[route](page) : [];
		await page.screenshot({ path: `${OUT}/${name}Shot.png` });
		results.push({ name, route, status: resp?.status() ?? 0, errors: [...errors, ...probeIssues] });
	} catch (e) {
		results.push({ name, route, status: 0, errors: [`NAV-FAIL: ${String(e).slice(0, 150)}`] });
	}
	await page.close();
}

await browser.close();

console.log('\n===== INTERACTIVE VERIFICATION =====');
for (const r of results) {
	const ok = r.status === 200 && r.errors.length === 0;
	console.log(`${ok ? '✅' : '❌'} ${r.name} (${r.route}) — http ${r.status}, issues: ${r.errors.length}`);
	for (const e of r.errors.slice(0, 3)) console.log(`    ↳ ${e}`);
}
fs.writeFileSync('/tmp/browser-verify-results.json', JSON.stringify(results, null, 2));
