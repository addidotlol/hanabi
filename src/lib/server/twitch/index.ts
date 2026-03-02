import { ok, err, ResultAsync } from 'neverthrow';
import { ApiClient } from '@twurple/api';
import { loadTokens, initAuthWithTokens, getUserId, getAuthProvider } from './auth.js';
import { startClients, stopClients } from './client.js';
import { getClientCount } from './sse.js';

// Re-export everything consumers need
export {
	addClient,
	removeClient,
	broadcast,
	broadcastValidated,
	broadcastAction,
	getClientCount
} from './sse.js';
export {
	exchangeCodeForTokens,
	saveTokens,
	loadTokens,
	deleteTokens,
	initAuthWithTokens,
	createAuthProvider,
	getAuthProvider,
	getUserId,
	TWITCH_SCOPES
} from './auth.js';
export { startClients, stopClients, getApiClient } from './client.js';
export { twitchEvent, type TwitchEvent, type TwitchEventType } from './schemas.js';
export { getBadgeImage, getBadgeInfo, invalidateBadgeCache, type BadgeScale } from './badges.js';

// ---------------------------------------------------------------------------
// Orchestration
// ---------------------------------------------------------------------------

let initialized = false;

export function isInitialized(): boolean {
	return initialized;
}

/** Resolve the broadcaster's channel name using a temporary ApiClient. */
function resolveChannel(
	provider: NonNullable<ReturnType<typeof getAuthProvider>>,
	userId: string
): ResultAsync<string, Error> {
	return ResultAsync.fromPromise(
		(async () => {
			const api = new ApiClient({ authProvider: provider });
			const user = await api.users.getUserById(userId);
			if (!user) throw new Error('Could not resolve user from token');
			return user.name;
		})(),
		(e) => new Error(`Failed to resolve channel: ${e}`)
	);
}

/**
 * Attempt to boot up the full Twitch integration:
 * 1. Load persisted tokens
 * 2. Create auth provider
 * 3. Resolve channel name from the API
 * 4. Start chat + EventSub clients
 *
 * Returns Ok(true) if successfully started, Ok(false) if no tokens found
 * (user needs to authenticate), or Err on failure.
 */
export function initialize(): ResultAsync<boolean, Error> {
	return loadTokens()
		.andThen((tokens) => initAuthWithTokens(tokens))
		.andThen(() => {
			const provider = getAuthProvider();
			const userId = getUserId();

			if (!provider || !userId) {
				return ResultAsync.fromSafePromise(Promise.resolve(false));
			}

			return resolveChannel(provider, userId).andThen((channel) =>
				startClients(provider, userId, channel).map(() => {
					initialized = true;
					console.log(`[hanabi] Twitch integration started for channel: ${channel}`);
					return true;
				})
			);
		})
		.orElse((error) => {
			// If tokens don't exist, that's not a fatal error - user just needs to auth
			if (error.message.includes('Failed to load tokens')) {
				console.log('[hanabi] No tokens found. Visit /auth/twitch to authenticate.');
				return ok(false);
			}
			return err(error);
		});
}

/**
 * Start Twitch integration after OAuth callback provides tokens.
 */
export function startAfterAuth(): ResultAsync<boolean, Error> {
	return loadTokens()
		.andThen((tokens) => initAuthWithTokens(tokens))
		.andThen(() => {
			const provider = getAuthProvider();
			const userId = getUserId();

			if (!provider || !userId) {
				return ResultAsync.fromSafePromise(Promise.resolve(false));
			}

			return resolveChannel(provider, userId).andThen((channel) =>
				startClients(provider, userId, channel).map(() => {
					initialized = true;
					console.log(`[hanabi] Twitch integration started for channel: ${channel}`);
					return true;
				})
			);
		});
}

/**
 * Shut down all Twitch connections cleanly.
 */
export async function shutdown(): Promise<void> {
	await stopClients();
	initialized = false;
	console.log('[hanabi] Twitch integration shut down');
}

/**
 * Get a status summary for debugging / API responses.
 */
export function getStatus(): {
	initialized: boolean;
	userId: string | null;
	sseClients: number;
} {
	return {
		initialized,
		userId: getUserId(),
		sseClients: getClientCount()
	};
}
