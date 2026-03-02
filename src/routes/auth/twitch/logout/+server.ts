import { redirect } from '@sveltejs/kit';
import { deleteTokens, shutdown } from '$lib/server/twitch/index.js';
import type { RequestHandler } from './$types.js';

export const POST: RequestHandler = async () => {
	await shutdown();

	const result = await deleteTokens();
	if (result.isErr()) {
		console.error('[hanabi/auth] Failed to clear saved tokens:', result.error.message);
	}

	redirect(302, '/?auth=logged-out');
};
