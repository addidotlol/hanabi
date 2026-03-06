import type { PageServerLoad } from './$types.js';
import type { HotkeyConfig } from '$lib/hotkeys.js';

const defaultTitleData = {
	title: 'cozy rain day stream',
	category: 'Just Chatting'
};

export const load: PageServerLoad = async ({ fetch, locals }) => {
	let titleData = defaultTitleData;
	let hotkeys: HotkeyConfig = [];
	let kanadeData = { port: 24124 };

	try {
		const response = await fetch('/api/overlay/title');
		if (response.ok) {
			titleData = (await response.json()) as typeof defaultTitleData;
		}
	} catch {
		titleData = defaultTitleData;
	}

	try {
		const response = await fetch('/api/hotkeys');
		if (response.ok) {
			hotkeys = (await response.json()) as HotkeyConfig;
		}
	} catch {
		hotkeys = [];
	}

	try {
		const response = await fetch('/api/overlay/kanade');
		if (response.ok) {
			kanadeData = (await response.json()) as typeof kanadeData;
		}
	} catch {
		kanadeData = { port: 24124 };
	}

	return {
		twitchConnected: locals.twitchConnected,
		titleData,
		hotkeys,
		kanadeData
	};
};
