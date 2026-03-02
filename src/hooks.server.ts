import type { Handle } from '@sveltejs/kit';
import { initialize, isInitialized } from '$lib/server/twitch/index.js';

declare global {
	var __hanabiBootPromise: Promise<void> | undefined;
}

// ---------------------------------------------------------------------------
// Auto-start Twitch integration on server boot
// ---------------------------------------------------------------------------

async function boot(): Promise<void> {
	if (globalThis.__hanabiBootPromise) {
		return globalThis.__hanabiBootPromise;
	}

	globalThis.__hanabiBootPromise = (async () => {
		console.log('[hanabi] Attempting to initialize Twitch integration...');
		const result = await initialize();

		result.match(
			(started) => {
				if (started) {
					console.log('[hanabi] Twitch integration is live.');
				} else {
					console.log('[hanabi] No stored credentials. Visit /auth/twitch to connect.');
				}
			},
			(error) => {
				console.error('[hanabi] Failed to initialize Twitch integration:', error.message);
			}
		);
	})();

	return globalThis.__hanabiBootPromise;
}

// Fire-and-forget on first import (server startup)
boot();

// ---------------------------------------------------------------------------
// Request hook
// ---------------------------------------------------------------------------

export const handle: Handle = async ({ event, resolve }) => {
	// Expose connection status to all routes via locals
	event.locals.twitchConnected = isInitialized();
	return resolve(event);
};
