import { redirect } from '@sveltejs/kit';

// VelocityCurl is called Wobble now. This keeps old links working.
export const load = () => redirect(308, '/wobble');
