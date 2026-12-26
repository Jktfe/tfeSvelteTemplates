import { redirect } from '@sveltejs/kit';

// PicassoPortfolio is called Kintsugi now. This keeps old links working.
export const load = () => redirect(308, '/kintsugi');
