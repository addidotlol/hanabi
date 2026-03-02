import { TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET } from '$env/static/private';
import { RefreshingAuthProvider, exchangeCode, type AccessToken } from '@twurple/auth';
import { ok, err, ResultAsync } from 'neverthrow';
import fs from 'node:fs/promises';
import path from 'node:path';

const TOKEN_PATH = path.resolve('data/tokens.json');

// ---------------------------------------------------------------------------
// Token persistence
// ---------------------------------------------------------------------------

export function loadTokens(): ResultAsync<AccessToken, Error> {
	return ResultAsync.fromPromise(
		fs.readFile(TOKEN_PATH, 'utf-8').then((raw) => JSON.parse(raw) as AccessToken),
		(e) => new Error(`Failed to load tokens: ${e}`)
	);
}

export function saveTokens(tokens: AccessToken): ResultAsync<void, Error> {
	return ResultAsync.fromPromise(
		fs
			.mkdir(path.dirname(TOKEN_PATH), { recursive: true })
			.then(() => fs.writeFile(TOKEN_PATH, JSON.stringify(tokens, null, '\t'), 'utf-8')),
		(e) => new Error(`Failed to save tokens: ${e}`)
	);
}

export function deleteTokens(): ResultAsync<void, Error> {
	return ResultAsync.fromPromise(
		fs.unlink(TOKEN_PATH).catch(() => {}),
		(e) => new Error(`Failed to delete tokens: ${e}`)
	);
}

// ---------------------------------------------------------------------------
// Auth provider (singleton)
// ---------------------------------------------------------------------------

let authProvider: RefreshingAuthProvider | null = null;
let currentUserId: string | null = null;

export function getAuthProvider(): RefreshingAuthProvider | null {
	return authProvider;
}

export function getUserId(): string | null {
	return currentUserId;
}

export function createAuthProvider(): RefreshingAuthProvider {
	const provider = new RefreshingAuthProvider({
		clientId: TWITCH_CLIENT_ID,
		clientSecret: TWITCH_CLIENT_SECRET
	});

	provider.onRefresh(async (_userId, newTokenData) => {
		const result = await saveTokens(newTokenData);
		if (result.isErr()) {
			console.error('[hanabi] Failed to persist refreshed tokens:', result.error.message);
		}
	});

	authProvider = provider;
	return provider;
}

export function initAuthWithTokens(
	tokenData: AccessToken
): ResultAsync<RefreshingAuthProvider, Error> {
	return ResultAsync.fromPromise(
		(async () => {
			const provider = authProvider ?? createAuthProvider();
			const userId = await provider.addUserForToken(tokenData, ['chat']);
			currentUserId = userId;
			return provider;
		})(),
		(e) => new Error(`Failed to init auth provider: ${e}`)
	);
}

// ---------------------------------------------------------------------------
// OAuth code exchange
// ---------------------------------------------------------------------------

export function exchangeCodeForTokens(
	code: string,
	redirectUri: string
): ResultAsync<AccessToken, Error> {
	return ResultAsync.fromPromise(
		exchangeCode(TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET, code, redirectUri),
		(e) => new Error(`Failed to exchange OAuth code: ${e}`)
	);
}

// ---------------------------------------------------------------------------
// Scopes required for all the events we subscribe to
// ---------------------------------------------------------------------------

export const TWITCH_SCOPES = [
	// Chat
	'chat:read',
	'chat:edit',
	// Subscriptions
	'channel:read:subscriptions',
	// Channel points
	'channel:read:redemptions',
	// Hype train
	'channel:read:hype_train',
	// Polls
	'channel:read:polls',
	// Predictions
	'channel:read:predictions',
	// Bits/cheers
	'bits:read',
	// Follows (moderator scope required for EventSub)
	'moderator:read:followers'
];
