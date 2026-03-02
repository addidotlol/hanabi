import type { PageServerLoad } from './$types.js';

const defaultTitleData = {
	title: 'cozy rain day stream',
	category: 'Just Chatting'
};

export const load: PageServerLoad = async ({ fetch, locals }) => {
	let titleData = defaultTitleData;

	try {
		const response = await fetch('/api/overlay/title');
		if (response.ok) {
			titleData = (await response.json()) as typeof defaultTitleData;
		}
	} catch {
		titleData = defaultTitleData;
	}

	return {
		twitchConnected: locals.twitchConnected,
		titleData
	};
};
