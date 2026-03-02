import { redirect, error } from '@sveltejs/kit';
import { TWITCH_REDIRECT_URI } from '$env/static/private';
import {
	exchangeCodeForTokens,
	saveTokens,
	createAuthProvider,
	startAfterAuth
} from '$lib/server/twitch/index.js';
import type { RequestHandler } from './$types.js';

export const GET: RequestHandler = async ({ url }) => {
	const code = url.searchParams.get('code');
	const errorParam = url.searchParams.get('error');

	if (errorParam) {
		const description = url.searchParams.get('error_description') ?? 'Unknown error';
		error(400, `Twitch OAuth error: ${description}`);
	}

	if (!code) {
		error(400, 'Missing authorization code');
	}

	// Exchange the auth code for tokens
	const tokenResult = await exchangeCodeForTokens(code, TWITCH_REDIRECT_URI);

	if (tokenResult.isErr()) {
		console.error('[hanabi/auth] Token exchange failed:', tokenResult.error.message);
		error(500, 'Failed to exchange authorization code');
	}

	const tokens = tokenResult.value;

	// Persist tokens to disk
	const saveResult = await saveTokens(tokens);

	if (saveResult.isErr()) {
		console.error('[hanabi/auth] Failed to save tokens:', saveResult.error.message);
		error(500, 'Failed to save authentication tokens');
	}

	// Ensure auth provider exists
	createAuthProvider();

	// Boot the Twitch integration
	const startResult = await startAfterAuth();

	if (startResult.isErr()) {
		console.error('[hanabi/auth] Failed to start Twitch integration:', startResult.error.message);
		error(500, 'Authenticated but failed to start Twitch integration');
	}

	console.log('[hanabi/auth] OAuth flow complete, Twitch integration running');
	redirect(302, '/?auth=success');
};
