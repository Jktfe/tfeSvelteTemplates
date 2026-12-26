import { redirect } from '@sveltejs/kit';

// VariableProximity is called Tiptoe now. This keeps old links working.
export const load = () => redirect(308, '/tiptoe');
