// Same-origin demo frames have a separate document and cannot inherit the page theme.
export function mirrorTheme(frame: HTMLIFrameElement) {
	const root = document.documentElement;
	function sync() {
		const preview = frame.contentDocument?.documentElement;
		const mode = root.getAttribute('data-theme');
		if (mode) preview?.setAttribute('data-theme', mode);
		else preview?.removeAttribute('data-theme');
	}
	const observer = new MutationObserver(sync);
	observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
	frame.addEventListener('load', sync);
	sync();
	return () => {
		observer.disconnect();
		frame.removeEventListener('load', sync);
	};
}
