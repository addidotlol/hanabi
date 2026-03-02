import { ok, err, ResultAsync } from 'neverthrow';
import { getApiClient } from './client.js';
import { getUserId } from './auth.js';
import fs from 'node:fs/promises';
import path from 'node:path';

// ---------------------------------------------------------------------------
// Badge cache
//
// On first request for a badge, we:
//   1. Fetch the badge metadata from the Twitch API (global + channel)
//   2. Download the image from Twitch CDN
//   3. Write it to data/badges/{setId}/{version}.png
//   4. Serve it from disk on subsequent requests
//
// The metadata (URL mapping) is held in memory and refreshed on demand.
// ---------------------------------------------------------------------------

const BADGE_DIR = path.resolve('data/badges');

type BadgeInfo = {
	url1x: string;
	url2x: string;
	url4x: string;
	title: string;
};

// In-memory lookup: `${setId}/${version}` -> BadgeInfo
let badgeLookup: Map<string, BadgeInfo> | null = null;
let lastFetchedAt = 0;
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

// ---------------------------------------------------------------------------
// Metadata fetch
// ---------------------------------------------------------------------------

export function fetchBadgeMetadata(): ResultAsync<Map<string, BadgeInfo>, Error> {
	const api = getApiClient();
	const userId = getUserId();

	if (!api || !userId) {
		return ResultAsync.fromPromise(
			Promise.reject(new Error('Twitch API client not initialized')),
			(e) => e as Error
		);
	}

	return ResultAsync.fromPromise(
		(async () => {
			const [globalBadges, channelBadges] = await Promise.all([
				api.chat.getGlobalBadges(),
				api.chat.getChannelBadges(userId)
			]);

			const lookup = new Map<string, BadgeInfo>();

			// Global first, then channel badges override
			for (const set of [...globalBadges, ...channelBadges]) {
				for (const version of set.versions) {
					const key = `${set.id}/${version.id}`;
					lookup.set(key, {
						url1x: version.getImageUrl(1),
						url2x: version.getImageUrl(2),
						url4x: version.getImageUrl(4),
						title: version.title
					});
				}
			}

			badgeLookup = lookup;
			lastFetchedAt = Date.now();
			console.log(`[hanabi/badges] Cached metadata for ${lookup.size} badges`);
			return lookup;
		})(),
		(e) => new Error(`Failed to fetch badge metadata: ${e}`)
	);
}

function ensureMetadata(): ResultAsync<Map<string, BadgeInfo>, Error> {
	if (badgeLookup && Date.now() - lastFetchedAt < CACHE_TTL_MS) {
		return ResultAsync.fromSafePromise(Promise.resolve(badgeLookup));
	}
	return fetchBadgeMetadata();
}

// ---------------------------------------------------------------------------
// Image cache (disk)
// ---------------------------------------------------------------------------

function badgePath(setId: string, version: string, scale: 1 | 2 | 4): string {
	return path.join(BADGE_DIR, setId, `${version}_${scale}x.png`);
}

async function readCached(
	setId: string,
	version: string,
	scale: 1 | 2 | 4
): Promise<Buffer | null> {
	try {
		return await fs.readFile(badgePath(setId, version, scale));
	} catch {
		return null;
	}
}

async function downloadAndCache(
	url: string,
	setId: string,
	version: string,
	scale: 1 | 2 | 4
): Promise<Buffer> {
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`Failed to download badge image: ${response.status} ${response.statusText}`);
	}

	const buffer = Buffer.from(await response.arrayBuffer());
	const filePath = badgePath(setId, version, scale);
	await fs.mkdir(path.dirname(filePath), { recursive: true });
	await fs.writeFile(filePath, buffer);
	return buffer;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export type BadgeScale = 1 | 2 | 4;

/**
 * Get a badge image by set ID and version. Downloads and caches on first hit.
 * Returns the image buffer and content type, or an error.
 */
export function getBadgeImage(
	setId: string,
	version: string,
	scale: BadgeScale = 4
): ResultAsync<{ buffer: Buffer; contentType: string; title: string }, Error> {
	return ensureMetadata().andThen((lookup) => {
		const key = `${setId}/${version}`;
		const info = lookup.get(key);

		if (!info) {
			return ResultAsync.fromPromise(
				Promise.reject(new Error(`Badge not found: ${key}`)),
				(e) => e as Error
			);
		}

		const url = scale === 1 ? info.url1x : scale === 2 ? info.url2x : info.url4x;

		return ResultAsync.fromPromise(
			(async () => {
				// Try disk cache first
				const cached = await readCached(setId, version, scale);
				if (cached) {
					return { buffer: cached, contentType: 'image/png', title: info.title };
				}

				// Download, cache, and return
				const buffer = await downloadAndCache(url, setId, version, scale);
				return { buffer, contentType: 'image/png', title: info.title };
			})(),
			(e) => new Error(`Failed to get badge image: ${e}`)
		);
	});
}

/**
 * Get badge metadata only (URLs and title) without downloading the image.
 */
export function getBadgeInfo(setId: string, version: string): ResultAsync<BadgeInfo, Error> {
	return ensureMetadata().andThen((lookup) => {
		const key = `${setId}/${version}`;
		const info = lookup.get(key);
		if (!info) {
			return err(new Error(`Badge not found: ${setId}/${version}`));
		}
		return ok(info);
	});
}

/**
 * Invalidate the in-memory badge cache. Disk cache is kept.
 */
export function invalidateBadgeCache(): void {
	badgeLookup = null;
	lastFetchedAt = 0;
	console.log('[hanabi/badges] Metadata cache invalidated');
}
