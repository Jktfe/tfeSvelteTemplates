import type { BrowserContext, Page } from '@playwright/test';

/** OpenStreetMap's map pictures come from volunteers. Our tests run all day, so they get a blank one. */
export const blankMapTiles = (where: BrowserContext | Page) =>
	where.route(/tile\.openstreetmap\.org/, (route) => route.fulfill({ contentType: 'image/png', body: Buffer.from(blank, 'base64') }));

const blank = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
