// A tool for running this repo, easier to read without type notes.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck
// Takes the catalogue's pictures, with only the demo in shot, so it's easy to see on the home page.
//
// Start the site first (bun run dev), and then:
//   node scripts/catalogue-pictures.mjs MagicCard PhotoRing
//
// Leave out the names to take them all. To add one, put it in the list below.
// It needs cwebp (brew install webp). Set SITE if the site isn't on port 5173, and
// CHROMIUM to use a browser of your own.
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { chromium } from '@playwright/test';

const site = process.env.SITE ?? 'http://localhost:5173';

/** Holds confetti or sparks still, this many milliseconds in. */
const freeze = (page, ms) =>
	page.evaluate((ms) => {
		for (const animation of document.querySelector('.burst').getAnimations({ subtree: true })) {
			animation.pause();
			animation.currentTime = ms;
		}
	}, ms);

// Small things are drawn bigger, so they can still be made out on the front page.
const zoom = (by) => `zoom: ${by}; width: ${800 / by}px; height: ${500 / by}px; align-items: center`;
const wait = (ms) => (page) => page.waitForTimeout(ms);
// Presses from inside the page, as the stage may cover what a pointer would have to reach.
const press = async (page, selector, ms = 500) => {
	await page.locator(selector).first().evaluate((el) => el.click());
	await page.waitForTimeout(ms);
};

// route: the demo page. show: the part of it to photograph.
// hide: anything that doesn't fit. style: any changes that make a better picture. pose: what to do just before taking it.
// AuthShot, DashboardShot and ProfileShot aren't listed. Those pages need a real sign-in, so their
// pictures were taken once from a temporary page that drew them with a made-up user. Nothing here
// gets past the sign-in.
const pictures = {
	BubblePacking: {
		route: '/bubblepacking',
		show: '.chart-story',
		hide: '.find, details',
		style: 'align-items: center; padding: 0.5rem 1.5rem',
		pose: (page) => page.waitForTimeout(600)
	},
	ExplainerCanvas: {
		route: '/explainercanvas',
		show: '.case',
		hide: '.case > :is(h3, p), .tfe-explainer > button',
		style: '--explainer-height: 42rem; padding: 0',
		pose: async (page) => {
			await page.locator('.case summary').first().evaluate((goose) => goose.click());
			await page.waitForTimeout(700);
		}
	},
	BeforeAfter: {
		route: '/beforeafter',
		show: '.demo > section',
		hide: '.review, h3',
		style: 'padding: 0 3.5rem',
		pose: (page) => page.waitForTimeout(100)
	},
	EqualizerBars: {
		route: '/equalizerbars',
		show: '.stage',
		style: 'align-items: center',
		pose: async (page) => {
			await page.locator('.stage button').click();
			await page.waitForTimeout(2900);
		}
	},
	AudioPlayer: {
		route: '/audioplayer',
		show: '.album',
		hide: '.album > p, .album > .player:nth-of-type(n + 3)',
		pose: async (page) => {
			const bar = page.locator('.album .player input').first();
			await bar.focus();
			for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
			await bar.blur();
			await page.waitForTimeout(300);
		}
	},
	ProgressBar: {
		route: '/progressbar',
		show: '.wardrobe',
		hide: '.wardrobe h3, .wardrobe button',
		style: 'font-size: 2rem',
		pose: async (page) => {
			// Step 4 was upside down.
			for (let i = 0; i < 4; i++) await page.locator('.wardrobe button').evaluate((button) => button.click());
			await page.waitForTimeout(600);
		}
	},
	OrbitalRing: { route: '/orbitalring', show: '.night', hide: 'h3, p, .orbital-fit > button', pose: (page) => page.waitForTimeout(3000) },
	Sidebar: { route: '/sidebar', show: '.sbd-hotel', style: 'flex-direction: row', pose: (page) => page.waitForTimeout(300) },
	StaggeredMenu: {
		route: '/staggeredmenu',
		show: '.sm-card',
		hide: '.sm-waiters',
		style: 'display: grid; align-content: center',
		pose: async (page) => {
			await page.locator('.sm-courses a', { hasText: 'Pie' }).click();
			await page.mouse.move(0, 0);
			await page.waitForTimeout(1500);
		}
	},
	FloatingDock: {
		route: '/floatingdock/sandbox?desk=pets',
		show: 'article',
		hide: 'header',
		style: 'background: #fff; padding: 1rem 9rem 7rem; max-width: none',
		pose: async (page) => {
			await page.addStyleTag({ content: '.dock { z-index: 999999 !important }' });
			await page.locator('.dock-item').nth(2).hover();
			await page.waitForTimeout(400);
		}
	},
	InfiniteCardSlider: { route: '/infinitecardslider', show: '.csd > section', hide: 'h3, .controls', pose: (page) => page.waitForTimeout(500) },
	Stepper: {
		route: '/stepper',
		show: '.cat',
		hide: 'h3, .hint',
		pose: async (page) => {
			// The first whistle goes wrong, and the cat looks at you.
			for (let i = 0; i < 2; i++) await page.locator('.scene button').click();
			await page.mouse.move(0, 0);
			await page.waitForTimeout(1000);
		}
	},
	PinInput: {
		route: '/pininput',
		show: '.gran',
		hide: '.copy, .gran > button',
		pose: async (page) => {
			await page.locator('.gran input').fill('482913');
			await page.waitForTimeout(1000);
		}
	},
	MagneticButton: {
		route: '/magneticbutton',
		show: '.kitchen',
		pose: async (page) => {
			const box = await page.locator('.volunteers button').nth(1).boundingBox();
			await page.mouse.move(box.x - 12, box.y + box.height + 14, { steps: 4 });
			await page.waitForTimeout(600);
		}
	},
	DragGallery: {
		route: '/draggallery',
		show: '.table',
		hide: '.table > h3, .table > p, .tfe-film-buttons, .tfe-film figcaption',
		pose: async (page) => {
			await page.locator('.tfe-film li').nth(3).evaluate((el) => el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }));
			await page.waitForTimeout(500);
		}
	},
	FanDeckCarousel: {
		route: '/fandeckcarousel',
		show: '.tent',
		hide: '.tent > p, .tent > h3, .tfe-fan-buttons',
		pose: (page) => page.waitForTimeout(300)
	},
	MomentumSlider: {
		route: '/momentumslider',
		show: '.report',
		hide: '.small, h3, .note, .tfe-momentum-buttons',
		pose: async (page) => {
			await page.locator('.tfe-momentum-row li').nth(2).evaluate((el) => el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }));
			await page.waitForTimeout(500);
		}
	},
	CardStackMotionFlip: {
		route: '/cardstackmotionflip',
		show: '.reviews',
		hide: '.reviews h3, .tfe-deck-controls',
		pose: async (page) => {
			const { x, y, width } = await page.locator('.tfe-deck li').first().boundingBox();
			await page.mouse.move(x + width / 2, y + 200);
			await page.mouse.down();
			await page.mouse.move(x + width / 2 + 75, y + 200, { steps: 5 });
			await page.waitForTimeout(500);
		}
	},
	DomeGallery: {
		route: '/domegallery',
		show: '.phone',
		hide: '.phone > p',
		pose: (page) => page.waitForTimeout(300)
	},
	AnimatedBeam: { route: '/animatedbeam', show: '.abd-night', hide: 'h3', pose: (page) => page.waitForTimeout(2600) },
	ClickSpark: {
		route: '/clickspark',
		show: '.quarry',
		style: 'align-items: center',
		pose: async (page) => {
			const rock = page.locator('.rock');
			const { width, height } = await rock.boundingBox();
			for (let i = 0; i < 3; i++) {
				await page.waitForTimeout(700); // One set of sparks at a time.
				await rock.click({ position: { x: width * 0.42, y: height * 0.45 } });
			}
			await freeze(page, 140);
		}
	},
	ToastNotification: {
		route: '/toastnotification',
		show: '.tn-demo > section',
		hide: '.tn-all, h3, p',
		style: 'display: block; padding: 2rem 25rem 2rem 2rem',
		pose: async (page) => {
			await page.addStyleTag({ content: '.tn-house { grid-template-columns: 1fr 1fr } .toasts { --toast-gap: 1.5rem; width: 24rem !important }' });
			for (const name of ['Fridge', 'Washing machine', 'Robot vacuum', 'Smoke alarm']) {
				await page.locator('.tn-house button', { hasText: name }).click();
			}
			await page.mouse.move(1, 1);
			await page.waitForTimeout(600);
		}
	},
	MagnetGrid: {
		route: '/magnetgrid',
		show: '.mg-field',
		hide: '.mg-words',
		pose: async (page) => {
			const box = await page.locator('.mg-field').boundingBox();
			await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.45);
			await page.waitForTimeout(400);
		}
	},
	ColorPicker: {
		route: '/colorpicker',
		show: 'div.cp-demo',
		hide: '.things, .cp-demo-state, figcaption',
		style: 'flex-direction: row; flex-wrap: nowrap; align-items: center; gap: 1.5rem; padding: 1.5rem',
		pose: () => {}
	},
	CookieBanner: {
		route: '/cookiebanner',
		show: '.demo-canvas',
		style: 'display: block; min-height: 0; padding: 1.25rem 1rem',
		// A shorter counter, so the question sits under it.
		pose: (page) => page.addStyleTag({ content: 'body > .demo-canvas .biscuits { max-width: 24rem } body > .demo-canvas .tag { margin-bottom: 0.75rem }' })
	},
	Tiptoe: {
		route: '/tiptoe',
		show: '.garden',
		style: 'justify-content: flex-end; padding: 0 1rem; border-radius: 0',
		pose: async (page) => {
			await page.waitForTimeout(1500); // Let the arriving wave finish.
			await page.mouse.move(470, 400);
			await page.waitForTimeout(400);
		}
	},
	Card: {
		route: '/card',
		show: '.cd-window',
		hide: '.cd-window > :nth-child(n + 3)',
		style: 'display: grid; grid-template-columns: 1fr 1fr; align-content: center; padding: 1rem 5rem; border: 0',
		pose: () => {}
	},
	KbdShortcut: {
		route: '/kbdshortcut',
		show: '.kb-demo > section',
		hide: 'h3',
		style: 'padding: 2rem 4rem; font-size: 1.375rem',
		pose: (page) => page.getByRole('button', { name: 'A Mac', exact: true }).evaluate((button) => button.click())
	},
	Combobox: {
		route: '/combobox',
		show: '.pizzeria',
		hide: 'h3, .order .buttons, .order > p',
		style: 'display: grid; justify-content: initial; padding: 2rem 3rem',
		pose: async (page) => {
			const box = page.getByRole('combobox', { name: 'Toppings' });
			for (const topping of ['pine', 'olive']) {
				await box.fill(topping);
				await box.press('Enter');
			}
			await box.press('Escape');
			await box.click();
			await page.waitForTimeout(600);
		}
	},
	ConfettiBurst: {
		route: '/confettiburst',
		show: '.wins',
		style: 'padding: 90px 60px 0 250px',
		pose: async (page) => {
			await page.locator('body > .wins input').nth(4).click();
			await freeze(page, 800);
		}
	},
	DatePicker: {
		route: '/datepicker',
		show: '.gym',
		hide: 'p',
		style: 'align-items: center; justify-content: flex-start; padding-top: 25px',
		pose: async (page) => {
			await page.locator('.gym .field').click();
			await page.locator('dialog[open] .day:enabled').nth(3).hover();
		}
	},
	DateRangePicker: { route: '/daterangepicker', show: '.visit', pose: (page) => page.waitForTimeout(300) },
	HoloCard: {
		route: '/holocard',
		show: '.hc-stage--trading',
		style: 'align-items: center; padding: 0',
		pose: async (page) => {
			// A smaller card, so all of it fits the wide picture.
			await page.addStyleTag({ content: '.hc-stage--trading .hc-card { width: 190px !important } .hc-stage--trading .hc-card p { font-size: 0.75rem !important }' });
			await page.mouse.move(150, 80, { steps: 4 });
			await page.waitForTimeout(600);
		}
	},
	MagicCard: {
		route: '/magiccard',
		show: '.museum',
		hide: 'h3, h3 + p',
		pose: async (page) => {
			await page.mouse.move(400, 300, { steps: 4 });
			await page.waitForTimeout(600);
		}
	},
	NavBar: {
		route: '/navbar/sandbox#behind-you',
		show: '.app',
		style: 'display: block; padding: 0; background: white; zoom: 1.25; width: 640px; height: 400px',
		pose: async (page) => {
			await page.getByRole('button', { name: 'Menu' }).click();
			await page.waitForTimeout(1200);
		}
	},
	PhotoCube: { route: '/photocube', show: '.pcd section', hide: 'h3', pose: (page) => page.waitForTimeout(2500) },
	FollowTheLeader: {
		route: '/followtheleader',
		show: '.ftl > .follow-the-leader',
		style: 'display: block; padding: 0',
		pose: async (page) => {
			await page.addStyleTag({ content: '.pond { height: 100%; } .follow-the-leader { --follower-size: 3.5rem; }' });
			const box = await page.locator('.pond').boundingBox();
			for (let i = 0; i <= 40; i++) {
				await page.mouse.move(box.x + box.width * (0.1 + i * 0.0175), box.y + box.height * (0.55 + 0.12 * Math.sin(i / 6)));
				await page.waitForTimeout(16);
			}
		}
	},
	HeavyWords: {
		route: '/heavywords',
		show: '.menu',
		hide: '.menu .small',
		style: 'display: grid; place-content: center; padding: 0; font-size: 1rem',
		pose: async (page) => {
			await page.addStyleTag({ content: '.dish { font-size: 5.75rem !important; white-space: nowrap; }' });
			await page.waitForTimeout(1500);
			const { x, y, width, height } = await page.locator('.dish .tfe-heavy-letter').nth(4).boundingBox();
			await page.mouse.move(x + width / 2, y + height / 2);
			await page.waitForTimeout(700);
		}
	},
	ShuffleGrid: { route: '/shufflegrid', show: '.shuffle-grid', hide: '.tfe-shuffle-count, li:nth-child(n + 4)', style: 'align-content: center; row-gap: 1.25rem; padding: 1.5rem; --shuffle-grid-card: 14rem', pose: (page) => page.waitForTimeout(500) },
	OneByOne: {
		route: '/onebyone',
		show: '.train',
		style: 'display: flex; flex-direction: column; justify-content: end; align-items: start; padding: 4rem',
		// Stopped partway: the first lines are sharp, and the last is still arriving.
		pose: (page) => page.locator('.train .one-by-one > *').evaluateAll((all) => all.forEach((el, i) => (el.style.cssText = `animation: none; opacity: ${[1, 1, 0.8, 0.3][i]}; filter: blur(${[0, 0, 1, 4][i]}px)`)))
	},
	CinemaReel: {
		route: '/cinemareel',
		show: '.cinema-reel',
		hide: 'figure:not(:nth-child(2)), figcaption span',
		// Held just after the spotlight finds it, as it starts to open.
		style: 'align-content: center; padding: 2rem 4rem',
		pose: (page) => page.locator('.cinema-reel-darkness').nth(1).evaluate((el) => (el.style.cssText = 'display: block; animation: none; transform: scale(2.6)'))
	},
	Kintsugi: {
		route: '/kintsugi',
		show: '.tfe-kintsugi',
		hide: 'figure:nth-child(n + 3), figcaption',
		// Books on the left, coming up off the heap, and the mug on the right, mended.
		style: 'display: grid; grid-template-columns: 1fr 1fr; gap: 3.5rem; align-content: center; padding: 2rem 3rem; background: #fbf7ee; color: #10151f; text-align: center',
		pose: (page) =>
			page.locator('.tfe-kintsugi figure').evaluateAll(([mug, books]) => {
				books.style.order = '-1';
				books.querySelector('svg').style.display = 'none';
				books.querySelectorAll('img').forEach((img) => (img.style.cssText += '; animation: none; transform: translate(calc((var(--x) - 50) * 0.24%), calc((72 - var(--y)) * 0.4%)) rotate(calc(var(--turn) * 0.8))'));
				mug.querySelectorAll('img, path').forEach((el) => (el.style.animation = 'none'));
				mug.querySelectorAll('path').forEach((path) => (path.style.strokeDasharray = 'none'));
			})
	},
	BarChart: { route: '/barchart', show: '.bar-chart', style: 'display: block; padding: 1.5rem', pose: (page) => page.waitForTimeout(800) },
	TagInput: {
		route: '/taginput',
		show: '.lunch',
		style: 'display: grid; align-content: center; padding: 1.5rem 2.5rem',
		pose: async (page) => {
			await page.addStyleTag({ content: '.lunch .hint, .lunch [role=status] { display: none; }' });
			const box = page.locator('.lunch input[type=text]');
			await box.fill('egg, socks, jam, more cheese');
			await box.press('Enter');
			await box.blur();
			await page.waitForTimeout(700);
		}
	},
	WordDrop: { route: '/worddrop', show: '.wd-room', style: 'display: block', pose: (page) => page.waitForTimeout(1500) },
	Kanban: {
		route: '/kanban',
		show: '.dragon',
		hide: 'h3:not(.column h3), .dragon > p',
		style: 'display: grid; align-content: center; padding: 1rem 2rem',
		pose: async (page) => {
			await page.locator('.dragon [data-id="toast"] summary').click();
			await page.locator('.dragon .board').evaluate((board) => (board.style.zoom = '0.75')); // So every card fits.
		}
	},
	NeonSign: {
		route: '/neonsign',
		show: '.plants',
		hide: '.plants button',
		style: 'display: grid; align-content: center; font-size: 2.1rem',
		pose: async (page) => {
			await page.waitForTimeout(1500); // Let it finish stuttering.
		}
	},
	Accordion: {
		route: '/accordion',
		show: '.keeper',
		style: 'display: grid; align-content: center; padding: 1rem 4rem',
		pose: async (page) => {
			await page.locator('.keeper summary').last().click();
			await page.waitForTimeout(500); // Let it finish opening.
		}
	},
	// The big one: the keeper and the whale.
	ComicReader: {
		route: '/comicreader',
		show: '.tfe-comic figure:nth-of-type(6)',
		style: 'display: block',
		pose: async (page) => {
			// Fill the card: the keeper on the left, and the whale looking back.
			await page.addStyleTag({ content: 'body > figure img { block-size: 100% !important; object-fit: cover; object-position: 18% center; } body > figure p { display: none; }' });
			await page.waitForTimeout(500);
		}
	},
	EmptyState: {
		route: '/emptystate',
		show: '.es-wall',
		style: 'display: grid; place-content: center',
		pose: (page) => page.waitForTimeout(100)
	},
	NotificationCentre: {
		route: '/notificationcentre',
		show: '.ncd-seaside',
		hide: '.ncd-seaside > h3, .ncd-hint, .ncd-state, .ncd-reset',
		style: 'display: flex; align-items: start; padding: 3rem 4rem; font-size: 1.1rem',
		pose: async (page) => {
			await page.getByRole('button', { name: /^Notifications,/ }).click();
			await page.waitForTimeout(400);
		}
	},
	CommandK: {
		route: '/commandk',
		show: '.ckd-table',
		style: 'place-content: center',
		pose: async (page) => {
			await page.addStyleTag({ content: '.ckd-bill { font-size: 1.3rem !important; width: 30rem !important; }' });
			for (const food of ['pot of tea', 'cake of', 'biscuit']) {
				await page.keyboard.press('ControlOrMeta+j');
				await page.getByRole('combobox').fill(food);
				await page.keyboard.press('Enter');
				await page.waitForTimeout(300);
			}
		}
	},
	Timeline: {
		route: '/timeline',
		show: '.goats',
		hide: '.goats > p, .goats li:nth-child(n + 4)',
		style: 'padding: 2.5rem 4rem',
		pose: (page) => page.waitForTimeout(2500) // Let the line draw itself.
	},
	Tabs: {
		route: '/tabs',
		show: '.biscuit',
		hide: '.biscuit .hint, .biscuit .answer',
		style: 'display: grid; align-content: center; padding: 2rem 5rem; font-size: 1.2rem',
		pose: async (page) => {
			await page.getByRole('tab', { name: 'The crumbs' }).click();
			await page.waitForTimeout(500); // Let the line get there.
		}
	},
	TerminalWindow: {
		route: '/terminalwindow',
		show: '.tw-demo > section',
		hide: 'h3',
		style: 'align-items: center',
		pose: async (page) => {
			await page.locator('.tfe-terminal-skip').last().click();
			await page.mouse.move(0, 0);
			await page.waitForTimeout(3500); // Until the cursor rests.
		}
	},
	Marquee: {
		route: '/marquee',
		show: '.film',
		hide: '.tfe-marquee-button, .film > p:not(.eyebrow)',
		pose: (page) => page.waitForTimeout(1500)
	},
	PortfolioPhotographer: {
		route: '/portfolio-photographer',
		show: '.tfe-portfolio',
		hide: '.tfe-marquee-button, .tfe-portfolio-words p',
		pose: (page) => page.waitForTimeout(6000)
	},
	MorphingDialog: {
		route: '/morphingdialog',
		show: '.md-street',
		style: 'flex-direction: row; justify-content: space-evenly; align-items: flex-end',
		pose: (page) => page.addStyleTag({ content: 'body > .md-street > .md-door { width: 10rem !important }' })
	},
	FilterChips: {
		route: '/filterchips',
		show: '.fc-demo > section',
		hide: 'h3',
		style: 'align-content: start; padding: 1rem',
		pose: async (page) => {
			await page.getByRole('checkbox', { name: /Alive/ }).check();
			await page.waitForTimeout(700); // Let the shelf empty and the count catch up.
		}
	},
	SegmentedControl: {
		route: '/segmentedcontrol',
		show: '.tea',
		hide: '.tea .buttons',
		style: 'display: grid; align-content: center; padding: 1rem; font-size: 1.4rem',
		pose: async (page) => {
			await page.locator('.tea input[value=both]').check();
			await page.waitForTimeout(500); // Let the highlight get there.
		}
	},
	RangeSlider: {
		route: '/rangeslider',
		show: '.porridge',
		style: 'display: grid; align-content: center; padding: 0 4rem',
		pose: async () => {}
	},
	Slider: {
		route: '/slider',
		show: '.pudding',
		hide: '.pudding .buttons',
		style: 'display: grid; align-content: center; padding: 0 5rem 1rem',
		pose: (page) => page.locator('.pudding input').fill('78')
	},
	PixelTrail: {
		route: '/pixeltrail',
		show: '.pixel-trail',
		style: 'display: block; padding: 0',
		pose: async (page) => {
			await page.addStyleTag({ content: '.pixel-trail .sky { min-height: 500px; border-radius: 0; } .pixel-trail .sky h4 { font-size: 2.8rem; }' });
			for (let i = 0; i <= 50; i++) {
				await page.mouse.move(90 + i * 12, 420 - Math.sin(i / 16) * 340, { steps: 2 });
				await page.waitForTimeout(4);
			}
		}
	},
	Sankey: { route: '/sankey', show: '.sankey', style: 'padding: 1rem 2rem; font-family: system-ui', pose: (page) => page.waitForTimeout(500) },
	PhotoRing: { route: '/photoring', show: '.prd section', hide: 'h3', pose: (page) => page.waitForTimeout(2500) },
	SwishButton: {
		route: '/swishbutton',
		show: '.swd-big',
		style: 'align-items: center; zoom: 1.6; width: 500px; height: 312.5px',
		pose: async (page) => {
			await page.mouse.move(330, 250, { steps: 4 });
			await page.waitForTimeout(160);
		}
	},
	Wobble: {
		route: '/wobble',
		show: '.study',
		style: 'display: block',
		pose: async (page) => {
			await page.waitForTimeout(3000);
			await page.locator('.study .leaning').evaluate((el) => el.style.setProperty('transform', 'skewX(-8deg)', 'important'));
		}
	},
	Lightbox: {
		route: '/lightbox',
		show: '.media-lightbox',
		hide: '.ml-thumbnail:last-child',
		style: 'display: grid; grid-template-columns: 1fr 1fr; align-content: center; padding: 0 8.5rem',
		pose: (page) => page.waitForTimeout(300)
	},
	UploadDropzone: {
		route: '/uploaddropzone',
		show: '.job',
		hide: '.row, .row ~ *, h3, h3 + p, [role=alert], li:nth-child(n + 4)',
		style: 'max-width: none',
		pose: async (page) => {
			await page.waitForTimeout(500);
			for (const name of ['My CV', '14 photos of the dog']) await page.locator('fieldset button', { hasText: name }).evaluate((button) => button.click());
			await page.waitForTimeout(500);
		}
	},
	AlertBanner: {
		route: '/alertbanner',
		show: '.ab-stack',
		hide: '.ab-stack > :nth-child(n + 5)',
		style: 'padding: 2rem 4rem; gap: 0.75rem',
		pose: wait(500)
	},
	Avatar: {
		route: '/avatar',
		show: '.av-stack > .av-card',
		style: `${zoom(2)}; border: 0`,
		pose: wait(500)
	},
	AvatarStack: {
		route: '/avatarstack',
		show: '.as-stack > .as-card',
		style: `${zoom(2.2)}; border: 0`,
		pose: wait(500)
	},
	BadgePill: {
		route: '/badgepill',
		show: '.bp-stack > .bp-card:nth-of-type(3)',
		style: zoom(1.8),
		pose: wait(500)
	},
	Breadcrumbs: {
		route: '/breadcrumbs',
		show: '.bc-demo',
		hide: '.bc-row:nth-child(n + 4), .bc-note, h4',
		style: zoom(1.4),
		pose: wait(500)
	},
	ContextMenu: {
		route: '/contextmenu',
		show: '.ctx-demo > section',
		hide: '.note',
		pose: async (page) => {
			const { x, y } = await page.locator('body > section .file-row').boundingBox();
			await page.mouse.click(x + 60, y + 20, { button: 'right' });
			await page.waitForTimeout(500);
		}
	},
	CopyButton: {
		route: '/copybutton',
		show: '.copy-demo > section:nth-of-type(2) .row',
		style: zoom(2.2),
		pose: async (page) => {
			await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
			await press(page, 'body > .row button:nth-of-type(2)', 300);
		}
	},
	Divider: {
		route: '/divider',
		show: '.dv-login',
		style: zoom(1.4),
		pose: wait(500)
	},
	Drawer: {
		route: '/drawer',
		show: '.dr-demo',
		pose: async (page) => {
			await page.locator('.dr-btn', { hasText: 'Right →' }).evaluate((button) => button.click());
			await page.waitForTimeout(700);
		}
	},
	ElectricBorder: {
		route: '/electricborder',
		show: '.eb-room',
		pose: wait(500)
	},
	HoldToConfirm: {
		route: '/holdtoconfirm',
		show: '.htc-demo > section',
		pose: async (page) => {
			await page.locator('body > section button').first().hover();
			await page.mouse.down();
			await page.waitForTimeout(800); // Held part of the way, so the fill shows.
		}
	},
	NoiseField: {
		route: '/noisefield',
		show: '.nf-stack > :first-child',
		pose: wait(500)
	},
	Pagination: {
		route: '/pagination',
		show: '.pg-demo > .pg-row:nth-of-type(2)',
		style: zoom(1.6),
		pose: wait(500)
	},
	Pendulum: {
		route: '/pendulum',
		show: '.pd-wall',
		pose: wait(900)
	},
	ProgressRing: {
		route: '/progressring',
		show: '.pr-stack > .pr-row',
		style: `${zoom(2)}; flex-direction: row; justify-content: center; gap: 1rem`,
		pose: wait(500)
	},
	ReadingTOC: {
		route: '/readingtoc',
		show: '.rt-layout',
		style: 'display: grid; grid-template-columns: 14rem 1fr; align-content: start; gap: 1.5rem; overflow: hidden',
		pose: async (page) => {
			await page.locator('input[name=variant][value=rail]').evaluate((radio) => radio.click());
			await page.waitForTimeout(500);
		}
	},
	ScrollProgressBar: {
		route: '/scrollprogressbar',
		show: '.spb-box',
		style: 'display: block; zoom: 1.5; width: 533px; height: 333px; overflow: auto',
		pose: async (page) => {
			await page.addStyleTag({ content: 'body > .spb-box > :first-child { --height: 10px !important }' });
			await page.locator('body > .spb-box').evaluate((el) => (el.scrollTop = el.scrollHeight * 0.4));
			await page.waitForTimeout(400);
		}
	},
	ScrollReveal: {
		route: '/scrollreveal',
		show: '.walk',
		pose: async (page) => {
			await page.locator('.walk').evaluate((el) => (el.scrollTop = 500));
			await page.waitForTimeout(1200);
		}
	},
	SkeletonLoader: {
		route: '/skeletonloader',
		show: '.sk-grid',
		style: 'display: grid; grid-template-columns: repeat(3, 1fr); align-content: center; gap: 1rem',
		pose: wait(500)
	},
	Switch: {
		route: '/switch',
		show: '.switch-demo > section:nth-of-type(4) .row',
		style: zoom(2),
		pose: wait(500)
	},
	Tilt3D: {
		route: '/tilt3d',
		show: '.t3-demo',
		hide: 'h3, .t3-controls, .t3-note',
		pose: async (page) => {
			const box = await page.locator('.t3-demo article').nth(1).boundingBox();
			await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.2, { steps: 8 });
			await page.waitForTimeout(600);
		}
	},
	Tooltip: {
		route: '/tooltip',
		show: '.placement-grid',
		style: 'zoom: 1.8; width: 444px; height: 278px; display: grid; grid-template-columns: repeat(2, max-content); justify-content: center; align-content: center; gap: 1.5rem 6rem',
		pose: async (page) => {
			await page.locator('.placement-grid button').first().hover();
			await page.waitForTimeout(600);
		}
	},
	TrueFocus: {
		route: '/truefocus',
		show: '.tf-demo > .tf-stage',
		pose: wait(1400)
	},
	Typewriter: {
		route: '/typewriter',
		show: '.tw-stage',
		style: 'border: 0',
		pose: wait(1800)
	},
	CinematicPreloader: {
		route: '/cinematicpreloader',
		show: '.cp-window',
		pose: async (page) => {
			await page.getByRole('button', { name: 'Play again' }).evaluate((button) => button.click());
			await page.waitForTimeout(700); // Part-way through the countdown.
		}
	},
	FlipCard: {
		route: '/flipcard',
		show: '.fcd-riddles',
		style: 'display: grid; grid-template-columns: repeat(3, 1fr); align-content: center; gap: 1rem',
		pose: async (page) => {
			await page.locator('.fcd-riddles button').nth(1).evaluate((button) => button.click());
			await page.waitForTimeout(900);
		}
	},
	GestureGate: {
		route: '/gesturegate',
		show: '.gg-frame',
		pose: wait(800)
	},
	LiquidGlassCard: {
		route: '/liquidglasscard',
		show: '.poster',
		pose: async (page) => {
			const box = await page.locator('.poster .pass').first().boundingBox();
			await page.mouse.move(box.x + box.width * 0.65, box.y + box.height * 0.35, { steps: 8 });
			await page.waitForTimeout(600);
		}
	},
	MasonryGrid: {
		route: '/masonrygrid',
		show: '.demo-layout',
		style: 'justify-content: flex-start',
		pose: wait(800)
	},
	NegativeDevelop: {
		route: '/negativedevelop',
		show: '.demo-canvas',
		pose: wait(2500)
	},
	ScrollShadows: {
		route: '/scrollshadows',
		show: '.demo-canvas',
		style: zoom(1.3),
		pose: async (page) => {
			await page.locator('.my-scroll-area *').evaluateAll((all) => all.forEach((el) => (el.scrollTop = 60)));
			await page.waitForTimeout(400);
		}
	},
	SplitView: {
		route: '/splitview',
		show: '.office > section',
		pose: wait(400)
	},
	TactileButton: {
		route: '/tactilebutton',
		show: '.demo-canvas',
		style: zoom(2),
		pose: wait(500)
	},
	WaveText: {
		route: '/wavetext',
		show: '.wtd-sea',
		pose: wait(900)
	},
	WaveformSeekBar: {
		route: '/waveformseekbar',
		show: '.wfsb-section',
		hide: 'h4, .wfsb-hint',
		style: 'max-width: none; margin: 0; padding: 2rem',
		pose: async (page) => {
			await page.locator('body > section audio').evaluate((audio) => (audio.currentTime = audio.duration * 0.55));
			await page.waitForTimeout(800);
		}
	},
	CountUp: {
		route: '/countup',
		show: '.cud > section',
		pose: wait(3500)
	},
	CRTScreen: {
		route: '/crtscreen',
		show: '.receiver',
		style: 'zoom: 0.9; width: 889px; height: 556px; max-width: none; padding: 0.5rem 7rem',
		pose: wait(800)
	},
	GlitchText: {
		route: '/glitchtext',
		show: '.gt-screen',
		pose: async (page) => {
			await page.getByRole('button', { name: 'Play again' }).evaluate((button) => button.click());
			await page.waitForTimeout(250);
		}
	},
	AnimatedText: {
		route: '/animated-text',
		show: '.atd-pie',
		style: 'padding: 0 6rem',
		pose: wait(600)
	},
	AuroraBackdrop: {
		route: '/aurora-backdrop',
		show: '.ab-frame',
		style: 'zoom: 1.6; width: 500px; height: 312.5px; min-height: 0; justify-content: flex-end; padding: 0',
		pose: wait(2000)
	},
	BentoGrid: {
		route: '/bentogrid',
		show: '.bg-section',
		hide: 'header',
		style: 'zoom: 0.85; width: 941px; height: 588px',
		pose: wait(600)
	},
	Cardwall: {
		route: '/cardwall',
		show: '.cw-frame',
		pose: wait(1500)
	},
	Countdown: {
		route: '/countdown',
		show: '.kitchen',
		style: 'align-items: center',
		pose: wait(10700) // Until the toast is in the air.
	},
	DotMatrixReveal: {
		route: '/dotmatrixreveal',
		show: '.dmr-stage',
		style: 'max-width: none; padding: 0; --dot-matrix-size: 40px; --dot-matrix-duration: 2000ms; border: 0',
		pose: async (page) => {
			await page.mouse.move(400, 250, { steps: 4 });
			await page.waitForTimeout(900); // Caught while the dots are still opening.
		}
	},
	Editor: {
		route: '/editor',
		show: '.ed-grid',
		style: 'display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-content: center; gap: 1rem; padding: 1rem; zoom: 0.8; width: 1000px; height: 625px; max-width: none',
		pose: wait(600)
	},
	ExpandingCard: {
		route: '/expandingcard',
		show: '.ec-stage',
		pose: wait(600)
	},
	PerspectiveGrid: {
		route: '/perspectivegrid',
		show: '.pgd-night',
		pose: wait(500)
	},
	ScratchToReveal: {
		route: '/scratchtoreveal',
		show: '.str-ticket',
		style: 'zoom: 1.3; width: 615px; height: 385px; display: block; padding: 0 4rem; align-content: center',
		pose: async (page) => {
			const box = await page.locator('body > .str-ticket .coating').boundingBox();
			await page.mouse.move(box.x + box.width * 0.15, box.y + box.height * 0.4);
			await page.mouse.down();
			for (const [x, y] of [[0.8, 0.35], [0.25, 0.55], [0.7, 0.65]]) await page.mouse.move(box.x + box.width * x, box.y + box.height * y, { steps: 10 });
			await page.mouse.up();
			await page.waitForTimeout(400);
		}
	},
	Spinner: {
		route: '/spinner',
		show: '.sp-stage',
		pose: wait(700)
	},
	DataGrid: {
		route: '/datagrid',
		show: '.dg-section:nth-of-type(2) .dg-stage',
		style: 'padding: 1rem 2rem',
		pose: wait(600)
	},
	Forms: {
		route: '/forms',
		show: '.forms-card > .step-section',
		style: 'justify-content: flex-start',
		pose: wait(600)
	},
	GeoViz: {
		route: '/geo',
		show: '.survey',
		hide: '.credit',
		style: 'zoom: 0.72; width: 1111px; height: 694px; max-width: none; margin: 0; justify-content: flex-start; padding: 1rem 6rem',
		pose: wait(1500)
	},
	PathMarquee: {
		route: '/pathmarquee',
		show: '.gallery',
		hide: 'h3, p, button',
		// No side padding, so the pictures run off both edges as a marquee should.
		style: 'padding: 0',
		pose: (page) => page.waitForTimeout(3000)
	},
	InteractiveCards: {
		route: '/interactivecards/sandbox',
		show: '.track',
		style: 'display: block; padding: 0',
		// The fan measures its stage, so give it the picture's shape and let it settle.
		pose: async (page) => {
			await page.addStyleTag({ content: 'body > .track { height: 100% !important } body > .track .stage { height: 500px !important }' });
			await page.waitForTimeout(1000);
		}
	},
	LinkImageHover: {
		route: '/linkimagehover',
		show: '.lh-story',
		style: 'display: block; zoom: 1.4; width: 571px; height: 357px; max-width: none; margin: 0; padding: 11rem 2rem 1rem',
		pose: async (page) => {
			await page.locator('.lh-story a').nth(1).focus();
			await page.waitForTimeout(700);
		}
	},
	Location: {
		route: '/maps/location',
		show: '.map-stage',
		style: 'justify-content: flex-start',
		pose: async (page) => {
			await page.locator('.loc-demo__tab', { hasText: 'Routing' }).evaluate((tab) => tab.click());
			await page.waitForTimeout(3000); // The map's tiles come from outside.
		}
	},
	Maps: {
		route: '/maps',
		show: '.map-stage',
		style: 'justify-content: flex-start',
		pose: async (page) => {
			await page.locator('.map-demo__tab', { hasText: 'MapMarkers' }).evaluate((tab) => tab.click());
			await page.waitForTimeout(3000); // The map's tiles come from outside.
		}
	},
	MembraneHero: {
		route: '/membrane-hero',
		show: '.mh-root',
		style: 'zoom: 0.83; width: 964px; height: 602px',
		pose: wait(800)
	},
	ShineBorder: {
		route: '/shineborder',
		show: '.sb-hero',
		style: 'zoom: 1.4; width: 571px; height: 357px; align-items: center',
		pose: wait(1800)
	},
	SplitFlap: {
		route: '/splitflap',
		show: '.sfd-board',
		style: 'zoom: 1.15; width: 696px; height: 435px; align-content: center',
		pose: wait(2500)
	}
};

const names = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });

for (const name of names.length ? names : Object.keys(pictures)) {
	const { route, show, hide, style = '', pose } = pictures[name];
	const page = await browser.newPage({ viewport: { width: 800, height: 500 }, deviceScaleFactor: 1.5 });
	await page.goto(site + route, { waitUntil: 'networkidle' });
	// Make the demo fill the picture, on top of the rest of the page.
	await page.locator(show).first().evaluate((el, style) => {
		const plain = getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)' && getComputedStyle(el).backgroundImage === 'none';
		el.style.cssText += `; position: fixed; inset: 0; z-index: 99999; box-sizing: border-box; width: 800px; height: 500px;
			margin: 0; border-radius: 0; display: flex; flex-direction: column; justify-content: center;
			${plain ? 'background: #f5f5f5; padding: 1.5rem;' : ''} ${style}`;
		document.body.append(el);
	}, style);
	if (hide) await page.addStyleTag({ content: `body > :is(${show.split(' ').at(-1)}) :is(${hide}) { display: none; }` });
	await pose(page);

	const file = `static/ComponentScreenshots/${name}Shot`;
	await page.screenshot({ path: `${file}.png` });
	execFileSync('cwebp', ['-quiet', '-q', '80', `${file}.png`, '-o', `${file}.webp`]);
	rmSync(`${file}.png`);
	await page.close();
	console.log(`${name}: done`);
}

await browser.close();
