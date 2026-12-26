// The same cookie recipe the guide shows, so the demo proves it works.
export const load = ({ cookies }) => ({ menuFolded: cookies.get('sidebar-demo-folded') === 'yes' });
