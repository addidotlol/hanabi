import { redirect } from '@sveltejs/kit';
import { TWITCH_CLIENT_ID, TWITCH_REDIRECT_URI } from '$env/static/private';
import { TWITCH_SCOPES } from '$lib/server/twitch/auth.js';
import type { RequestHandler } from './$types.js';

export const GET: RequestHandler = async () => {
	const params = new URLSearchParams({
		client_id: TWITCH_CLIENT_ID,
		redirect_uri: TWITCH_REDIRECT_URI,
		response_type: 'code',
		scope: TWITCH_SCOPES.join(' '),
		force_verify: 'true'
	});

	redirect(302, `https://id.twitch.tv/oauth2/authorize?${params.toString()}`);
};
