import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it.each(['terminalwindow', 'pixeltrail', 'noisefield'])('/%s shows no commands from our own tools', (name) => {
	const page = readFileSync(`src/routes/${name}/+page.svelte`, 'utf8');
	expect(page.match(/antcli|rooms post|cr_[0-9a-f]{8}|\$ ant \w+|A NICE TERMINAL/g)).toBeNull();
});
