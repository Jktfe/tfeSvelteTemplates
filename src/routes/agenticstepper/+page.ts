import { redirect } from '@sveltejs/kit';

// AnimatedBeam replaced AgenticStepper. This keeps old links working.
export const load = () => redirect(308, '/animatedbeam');
