import { redirect } from '@sveltejs/kit';

// CardStack replaced StreamShowcase. This keeps old links working.
export const load = () => redirect(308, '/cardstack');
