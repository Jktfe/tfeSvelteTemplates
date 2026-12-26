/**
 * Component documentation structural tests.
 *
 * Each component listed in `GOLD_STANDARD_DOCS` must:
 *   - load via the eager `import.meta.glob` in `server/componentDocs.ts`
 *   - start with `# ` (an H1) — never YAML front-matter (`---`)
 *   - contain every required H2 string in `REQUIRED_H2_SECTIONS` verbatim
 *
 * Section names are pinned by exact string. Renaming "Props Reference" to
 * "Props" intentionally breaks the test — the standard is the standard.
 *
 * The list is scoped to the Navigation & Shell shelf for batch 1.
 * Future batches add their components here as they're brought to standard.
 */

import { describe, it, expect } from 'vitest';
import { docsPaths, getDocsRawForPath } from './server/componentDocs';

const REQUIRED_H2_SECTIONS = [
	'## What Does It Do? (Plain English)',
	'## How It Works (Pseudo-Code)',
	'## State Flow Diagram',
	'## Props Reference',
	'## Edge Cases',
	'## Dependencies',
	'## File Structure'
] as const;

const GOLD_STANDARD_DOCS = [
	// Navigation & Shell
	'src/lib/components/Navbar.md',
	'src/lib/components/FlowChart.md',
	'src/lib/components/SpeedDial.md',
	'src/lib/components/PathMarquee.md',
	'src/lib/components/TextDiagram.md',
	'src/lib/components/FloatingDock.md',
	'src/lib/components/Drawer.md',
	'src/lib/components/Breadcrumbs.md',
	'src/lib/components/Pagination.md',
	'src/lib/components/ReadingTOC.md',
	'src/lib/components/ScrollProgressBar.md',
	'src/lib/components/CommandK.md',
	'src/lib/components/SplitView.md',

	// Controls & Input
	'src/lib/components/forms/Forms.md',
	'src/lib/components/PinInput.md',
	'src/lib/components/UploadDropzone.md',

	// Overnight-build batch (Pair A) — 2026-08-26
	'src/lib/components/GestureGate.md',
	'src/lib/components/DotMatrixReveal.md',
	'src/lib/components/Wobble.md',
	'src/lib/components/AudioPlayer.md',
	'src/lib/components/WaveformSeekBar.md',
	'src/lib/components/ScrollShadows.md',
	'src/lib/components/NegativeDevelop.md',
	'src/lib/components/CinematicPreloader.md',
	'src/lib/components/ComicReader.md',
	'src/lib/components/LiquidGlassCard.md',
	'src/lib/components/TactileButton.md',
	'src/lib/components/TerminalWindow.md',
	'src/lib/components/Switch.md',
	'src/lib/components/Slider.md',
	'src/lib/components/SegmentedControl.md',
	'src/lib/components/FilterChips.md',
	'src/lib/components/RatingStars.md',
	'src/lib/components/Stepper.md',
	'src/lib/components/Accordion.md',
	'src/lib/components/Tabs.md',
	'src/lib/components/ContextMenu.md',
	'src/lib/components/CopyButton.md',
	'src/lib/components/CookieBanner.md',
	'src/lib/components/KbdShortcut.md',
	'src/lib/components/Card.md',
	'src/lib/components/Tooltip.md',

	// Feedback & Identity
	'src/lib/components/ToastNotification.md',
	'src/lib/components/AlertBanner.md',
	'src/lib/components/EmptyState.md',
	'src/lib/components/SkeletonLoader.md',
	'src/lib/components/ProgressRing.md',
	'src/lib/components/ProgressBar.md',
	'src/lib/components/Spinner.md',
	'src/lib/components/BadgePill.md',
	'src/lib/components/Avatar.md',
	'src/lib/components/AvatarStack.md',
	'src/lib/components/StatCard.md',

	// Text, Time & Content Motion
	'src/lib/components/Typewriter.md',
	'src/lib/components/ShinyText.md',
	'src/lib/components/AnimatedText.md',
	'src/lib/components/WaveText.md',
	'src/lib/components/WordDrop.md',
	'src/lib/components/ScrambledText.md',
	'src/lib/components/TrueFocus.md',
	'src/lib/components/Tiptoe.md',
	'src/lib/components/HeavyWords.md',
	'src/lib/components/GlitchText.md',
	'src/lib/components/SplitFlap.md',
	'src/lib/components/TickerTape.md',
	'src/lib/components/Marquee.md',
	'src/lib/components/CodeBlock.md',
	'src/lib/components/Countdown.md',
	'src/lib/components/CountUp.md',
	'src/lib/components/Timeline.md',
	'src/lib/components/XrayText.md',

	// Cards & Layout
	'src/lib/components/CardStack.md',
	'src/lib/components/BentoGrid.md',
	'src/lib/components/Divider.md',
	'src/lib/components/ExpandingCard.md',
	'src/lib/components/ScratchToReveal.md',
	'src/lib/components/Cardwall.md',
	'src/lib/components/InteractiveCards.md',
	'src/lib/components/MagicCard.md',
	'src/lib/components/MorphingDialog.md',

	// Motion Primitives
	'src/lib/components/ShineBorder.md',
	'src/lib/components/SwishButton.md',
	'src/lib/components/MagneticButton.md',
	'src/lib/components/ClickSpark.md',
	'src/lib/components/FollowTheLeader.md',
	'src/lib/components/LinkImageHover.md',
	'src/lib/components/AnimatedBeam.md',
	'src/lib/components/ScrollReveal.md',
	'src/lib/components/OrbitalRing.md',
	'src/lib/components/MagnetGrid.md',
	'src/lib/components/PixelTrail.md',
	'src/lib/components/RippleGrid.md',
	'src/lib/components/EqualizerBars.md',
	'src/lib/components/ConfettiBurst.md',
	'src/lib/components/FlipCard.md',
	'src/lib/components/PhotoRing.md',
	'src/lib/components/PhotoCube.md',
	'src/lib/components/Tilt3D.md',
	'src/lib/components/Pendulum.md',

	// Ambient Surfaces
	'src/lib/components/AuroraBackdrop.md',
	'src/lib/components/MeshGradient.md',
	'src/lib/components/MembraneHero.md',
	'src/lib/components/PerspectiveGrid.md',
	'src/lib/components/NoiseField.md',
	'src/lib/components/NeonSign.md',
	'src/lib/components/CRTScreen.md',
	'src/lib/components/HoloCard.md',
	'src/lib/components/ElectricBorder.md',

	// Data & Visualisation
	'src/lib/components/DataGridBasic.md',
	'src/lib/components/DataGridAdvanced.md',
	'src/lib/components/DataGridFilters.md',
	'src/lib/components/CalendarHeatmap.md',
	'src/lib/components/Gantt.md',
	'src/lib/components/CinemaReel.md',
	'src/lib/components/Kintsugi.md',
	'src/lib/components/DragGallery.md',
	'src/lib/components/MomentumSlider.md',
	'src/lib/components/BubblePacking.md',
	'src/lib/components/RadialCluster.md',
	'src/lib/components/Sunburst.md',
	'src/lib/components/WordCloud.md',
	'src/lib/components/Sankey.md',
	'src/lib/components/ExplainerCanvas.md',

	// Media & Portfolio
	'src/lib/components/BeforeAfter.md',
	'src/lib/components/DomeGallery.md',
	'src/lib/components/PortfolioPhotographer.md',

	// Data-Backed Workflows
	'src/lib/components/Editor.md',
	'src/lib/components/FolderFiles.md',

	// Maps & Location
	'src/lib/components/Maps.md',
	'src/lib/components/Location.md',
	'src/lib/components/GlobePresence.md',
	'src/lib/components/GeoViz.md',

	// Auth & OSS Demo (one shared file documenting the auth system)
	'src/lib/components/AuthStatus.md',

	// Pitch batch (June 2026): Tier 1–3 workhorse components
	'src/lib/components/Combobox.md',
	'src/lib/components/DatePicker.md',
	'src/lib/components/DateRangePicker.md',
	'src/lib/components/TreeView.md',
	'src/lib/components/RichTextEditor.md',
	'src/lib/components/ColorPicker.md',
	'src/lib/components/TagInput.md',
	'src/lib/components/RangeSlider.md',
	'src/lib/components/Sparkline.md',
	'src/lib/components/LineChart.md',
	'src/lib/components/BarChart.md',
	'src/lib/components/DonutChart.md',
	'src/lib/components/Kanban.md',
	'src/lib/components/Sidebar.md',
	'src/lib/components/NotificationCentre.md',

	// Orphans brought to standard (previously undocumented / uncatalogued)
	'src/lib/components/StaggeredMenu.md',
	'src/lib/components/InfiniteCardSlider.md',

	// Docs-headers batch: workflow tooling and QA surfaces
	'src/lib/components/FanDeckCarousel.md',
	'src/lib/components/ShuffleGrid.md',
	'src/lib/components/OneByOne.md',
	'src/lib/components/HoldToConfirm.md',
	'src/lib/components/PaintChart.md',
	'src/lib/components/DatabaseStatus.md',
	'src/lib/components/CardStackMotionFlip.md',
	'src/lib/components/Lightbox.md'
] as const;

// UTF-8 BOM (U+FEFF) — constructed via String.fromCharCode so the literal
// doesn't appear in source (ESLint's no-irregular-whitespace would flag it).
const BOM = String.fromCharCode(0xfeff);

describe('componentDocs glob loader', () => {
	it('registers .md files under src/lib/components', () => {
		expect(docsPaths.length).toBeGreaterThan(0);
		for (const path of docsPaths) {
			expect(path.startsWith('src/lib/components/')).toBe(true);
			expect(path.endsWith('.md')).toBe(true);
		}
	});

	it('returns undefined for unknown paths', () => {
		expect(getDocsRawForPath('src/lib/components/__nope__.md')).toBeUndefined();
		expect(getDocsRawForPath('')).toBeUndefined();
	});
});

it('keeps template filler out of published guides', () => {
	const unfinished = docsPaths.filter((path) =>
		/^(?:Detailed explanation of |Setup component )/m.test(getDocsRawForPath(path) ?? '')
	);
	expect(unfinished).toEqual([]);
});

describe('Navigation & Shell — gold-standard docs', () => {
	for (const path of GOLD_STANDARD_DOCS) {
		describe(path.replace('src/lib/components/', ''), () => {
			const raw = getDocsRawForPath(path);

			it('loads via import.meta.glob', () => {
				expect(raw).toBeDefined();
			});

			it('starts with an H1 (no YAML front-matter)', () => {
				if (!raw) return;
				const trimmed = raw.startsWith(BOM) ? raw.slice(BOM.length) : raw;
				const head = trimmed.trimStart();
				expect(head.startsWith('# ')).toBe(true);
				expect(head.startsWith('---')).toBe(false);
			});

			for (const section of REQUIRED_H2_SECTIONS) {
				it(`contains required section: ${section}`, () => {
					if (!raw) return;
					expect(raw).toContain(section);
				});
			}
		});
	}
});
