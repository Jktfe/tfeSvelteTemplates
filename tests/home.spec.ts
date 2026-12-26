import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { standInForAnalytics } from './analytics';

type CatalogItem = {
	name: string;
	href: string;
	description: string;
};

type CatalogCategory = {
	name: string;
	summary: string;
	components: CatalogItem[];
};

type RepresentativeLink = {
	category: CatalogCategory;
	item: CatalogItem;
};

const catalog = readComponentCatalog();
const componentTotal = catalog.reduce((total, category) => total + category.components.length, 0);
const representativeLinks = catalog
	.map((category) => ({ category, item: category.components[0] }))
	.filter((entry): entry is RepresentativeLink => Boolean(entry.item));
const wordCloudEntry = catalog
	.flatMap((category) => category.components.map((item) => ({ category, item })))
	.find(({ item }) => item.name.toLowerCase() === 'wordcloud');

test.beforeEach(({ page }) => standInForAnalytics(page));

test.describe('homepage catalogue smoke', () => {
	test('shows eight different picks below the interactive board', async ({ page }) => {
		await page.goto('/');
		const picks = page.locator('#showstoppers a.t-card');
		await expect(picks).toHaveCount(8);
		const links = await picks.evaluateAll(cards => cards.map(card => card.getAttribute('href')));
		expect(new Set(links).size).toBe(8);
		expect(links).not.toContain('/splitflap');
		expect(links).not.toContain('/paintchart');
		await expect(page.locator('a[href="/paintchart"]').first()).toBeAttached();
	});

	test('loads and shows the v2 TFE / Svelte library hero', async ({ page }) => {
		const pageErrors = collectPageErrors(page);

		await page.goto('/');

		await expect(page).toHaveTitle(/TFE.*Svelte Templates/i);
		await expect(page.getByText(/TFE.*Svelte 5 Templates/i).first()).toBeVisible();
		await expect(
			page.getByRole('heading', {
				level: 1,
				name: /A Working\s+Library\s+of\s+Svelte\s+Parts\.?/i
			})
		).toBeVisible();
		await expect(page.getByText(/I.m @Jktfe/i)).toBeVisible();
		await expect(page.getByText(currentCountsPattern()).first()).toBeVisible();
		await expect(
			page.getByRole('link', {
				name: new RegExp(`Browse all\\s+${componentTotal}`, 'i')
			})
		).toBeVisible();
		expectNoPageErrors(pageErrors);
	});

	test('filters the catalogue from the wordcloud query string', async ({ page }) => {
		expect(wordCloudEntry, 'WordCloud must exist in componentCatalog.ts').toBeDefined();
		if (!wordCloudEntry) return;

		await page.goto('/?q=wordcloud');

		await expect(page.getByRole('searchbox', { name: /search components/i })).toHaveValue(
			/wordcloud/i
		);
		// Results replace the shelves.
		await expect(page.getByRole('group', { name: / shelf$/ })).toHaveCount(0);
		await expect(
			page.locator('.t-search-results').locator(cssHrefSelector(wordCloudEntry.item.href))
		).toContainText(wordCloudEntry.item.name);
	});

	test('keeps the address in step with the search, so it can be shared', async ({ page }) => {
		await page.goto('/', { waitUntil: 'networkidle' });
		const search = page.getByRole('searchbox', { name: /search components/i });

		await search.fill('globe');
		await expect(page).toHaveURL(/\/\?q=globe$/);
		await page.getByRole('button', { name: 'Clear', exact: true }).click();
		await expect(page).toHaveURL(/\/$/);
		await expect(search).toHaveValue('');
	});

	test('sends old links to whatever took their place', async ({ page }) => {
		for (const [from, to] of [['/streamshowcase', '/cardstack'], ['/agenticstepper', '/animatedbeam'], ['/liquidtabbar', '/segmentedcontrol'], ['/gsap-suite', '/']]) {
			// Asked for directly: WebKit trips over several redirected pages in a row.
			const response = await page.request.get(from);
			expect(response.ok()).toBe(true);
			expect(new URL(response.url()).pathname).toBe(to);
		}
	});

	test('hides a shelf and brings it back', async ({ page }) => {
		await page.goto('/', { waitUntil: 'networkidle' });
		const toggle = page.getByRole('radiogroup', { name: 'Cards & Layout shelf' });
		const shelf = page.getByRole('group', { name: 'Cards & Layout shelf' });
		await toggle.getByRole('radio', { name: 'Hide' }).click();
		await expect(shelf).toHaveCount(0);
		await toggle.getByRole('radio', { name: 'Open' }).click();
		await expect(shelf).toBeVisible();
	});

	test('exposes a representative route link from each catalogue shelf', async ({ page }) => {
		await page.goto('/');

		for (const { category, item } of representativeLinks) {
			const shelf = page.getByRole('group', {
				name: new RegExp(`^${escapeRegExp(category.name)} shelf$`, 'i')
			});
			await expect(shelf, `${category.name} shelf`).toBeVisible();

			const routeLink = shelf.locator(cssHrefSelector(item.href));
			await expect(routeLink, `${category.name} representative link`).toHaveCount(1);
			await expect(routeLink.first(), `${category.name} representative label`).toContainText(item.name);

			const response = await page.request.get(item.href);
			expect(response.status(), `${category.name}: ${item.href}`).toBeLessThan(500);
		}
	});

	test('renders the homepage in a small mobile viewport without obvious page errors', async ({
		page
	}) => {
		const pageErrors = collectPageErrors(page);

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/');

		await expect(
			page.getByRole('heading', {
				level: 1,
				name: /A Working\s+Library\s+of\s+Svelte\s+Parts\.?/i
			})
		).toBeVisible();
		await expect(page.getByRole('searchbox', { name: /search components/i })).toBeVisible();
		await expect(page.getByText(currentCountsPattern()).first()).toBeVisible();
		expectNoPageErrors(pageErrors);
	});
});

test('closing the search gives the page its scrolling back', async ({ page, isMobile }) => {
	test.skip(isMobile, 'Phones have no mouse wheel, and Playwright cannot swipe.');
	await page.goto('/', { waitUntil: 'networkidle' });
	const dialog = page.getByRole('dialog');
	const scrollY = () => page.evaluate(() => window.scrollY);

	const openings = [
		() => page.keyboard.press('ControlOrMeta+k'),
		() => page.getByRole('button', { name: /^Search \d+ components$/ }).click()
	];
	for (const openSearch of openings) {
		await openSearch();
		await expect(dialog).toBeVisible();
		const before = await scrollY();
		// Turn the wheel over the page, beside the search.
		await page.mouse.move(5, 400);
		await page.mouse.wheel(0, 300);
		await page.waitForTimeout(300);
		expect(await scrollY()).toBe(before);

		await page.keyboard.press('Escape');
		await expect(dialog).toBeHidden();
		await page.mouse.wheel(0, 300);
		await expect.poll(scrollY).toBeGreaterThan(before);
	}
});

test('the header and a ten-letter board fit a 320px phone', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.getByLabel(/Type up to 10 characters/).fill('WWWWWWWWWW');

	const board = page.locator('.board', { hasText: 'WWWWWWWWWW' });
	await expect(board).toBeVisible();
	const box = (await board.boundingBox())!;
	expect(box.x).toBeGreaterThanOrEqual(0);
	expect(box.x + box.width).toBeLessThanOrEqual(320);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

	const headerControls = page.locator('.navbar .end :is(button, a):visible');
	for (const control of await headerControls.all()) {
		const { width, height } = (await control.boundingBox())!;
		expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
	}
});

function collectPageErrors(page: Page) {
	const errors: string[] = [];
	page.on('pageerror', (error) => {
		errors.push(`pageerror: ${error.message}`);
	});
	page.on('console', (message) => {
		if (message.type() === 'error') {
			errors.push(`console.error: ${message.text()}`);
		}
	});
	return errors;
}

function expectNoPageErrors(errors: string[]) {
	expect(errors, errors.join('\n')).toEqual([]);
}

function currentCountsPattern() {
	return new RegExp(`${componentTotal}\\s+components\\s+.*${catalog.length}\\s+shelves`, 'i');
}

function readComponentCatalog(): CatalogCategory[] {
	const catalogPath = path.resolve(process.cwd(), 'src/lib/componentCatalog.ts');
	const sourceText = readFileSync(catalogPath, 'utf8');
	const sourceFile = ts.createSourceFile(
		catalogPath,
		sourceText,
		ts.ScriptTarget.Latest,
		true,
		ts.ScriptKind.TS
	);
	const initializer = findVariableInitializer(sourceFile, 'componentCategories');

	if (!initializer || !ts.isArrayLiteralExpression(initializer)) {
		throw new Error('Unable to find componentCategories array in src/lib/componentCatalog.ts');
	}

	return initializer.elements.map(readCategory).filter((category): category is CatalogCategory =>
		Boolean(category)
	);
}

function findVariableInitializer(sourceFile: ts.SourceFile, name: string) {
	let initializer: ts.Expression | undefined;

	const visit = (node: ts.Node) => {
		if (initializer) return;
		if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name) {
			initializer = node.initializer;
			return;
		}
		ts.forEachChild(node, visit);
	};

	visit(sourceFile);
	return initializer;
}

function readCategory(expression: ts.Expression): CatalogCategory | undefined {
	if (!ts.isObjectLiteralExpression(expression)) return undefined;

	const category: CatalogCategory = {
		name: '',
		summary: '',
		components: []
	};

	for (const property of expression.properties) {
		if (!ts.isPropertyAssignment(property)) continue;
		const propertyName = getPropertyName(property.name);

		if (propertyName === 'name') {
			category.name = getString(property.initializer) ?? '';
		}
		if (propertyName === 'summary') {
			category.summary = getString(property.initializer) ?? '';
		}
		if (propertyName === 'components' && ts.isArrayLiteralExpression(property.initializer)) {
			category.components = property.initializer.elements
				.map(readComponentCall)
				.filter((item): item is CatalogItem => Boolean(item));
		}
	}

	return category.name ? category : undefined;
}

function readComponentCall(expression: ts.Expression): CatalogItem | undefined {
	if (!ts.isCallExpression(expression)) return undefined;
	if (!ts.isIdentifier(expression.expression) || expression.expression.text !== 'component') return undefined;

	const [nameArg, hrefArg, , descriptionArg] = expression.arguments;
	const name = nameArg ? getString(nameArg) : undefined;
	const href = hrefArg ? getString(hrefArg) : undefined;
	const description = descriptionArg ? getString(descriptionArg) : '';

	if (!name || !href) return undefined;
	return { name, href, description: description ?? '' };
}

function getPropertyName(name: ts.PropertyName) {
	if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) return name.text;
	return undefined;
}

function getString(expression: ts.Expression) {
	if (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression)) {
		return expression.text;
	}
	return undefined;
}

function escapeRegExp(value: string) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cssHrefSelector(href: string) {
	return `a[href="${href.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"]`;
}
