import type { Page } from '@playwright/test';

/**
 * The analytics script comes from Vercel's server, which sometimes refuses it.
 * An empty stand-in keeps "no console errors" tests about our own pages.
 */
export const standInForAnalytics = (page: Page) =>
	page.route('https://va.vercel-scripts.com/**', (route) =>
		route.fulfill({ contentType: 'text/javascript', body: '' })
	);
