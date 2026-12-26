// The Editor only saves full web addresses, so complete our own "/img/…" ones.
// A saved address can be nonsense; pass it through so one bad card cannot crash the page.
export function fullAddress(address: string, page: URL): string {
	try {
		return new URL(address, page).href;
	} catch {
		return address;
	}
}
