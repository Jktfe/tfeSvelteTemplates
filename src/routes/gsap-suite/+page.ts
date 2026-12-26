import { redirect } from '@sveltejs/kit';

// Its components are native now, each with a page of its own. This keeps old links working.
export const load = () => redirect(308, '/');
