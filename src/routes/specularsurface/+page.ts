import { redirect } from '@sveltejs/kit';

// MagicCard replaced SpecularSurface. This keeps old links working.
export const load = () => redirect(308, '/magiccard');
