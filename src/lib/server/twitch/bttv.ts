interface BttvApiEmote {
	id: string;
	code: string;
}

interface BttvUserResponse {
	channelEmotes?: BttvApiEmote[];
	sharedEmotes?: BttvApiEmote[];
}

export interface BttvEmoteMatch {
	id: string;
	name: string;
	start: number;
	end: number;
	url: string;
}

const BTTV_GLOBAL_URL = 'https://api.betterttv.net/3/cached/emotes/global';
const BTTV_USER_URL = (channelId: string) =>
	`https://api.betterttv.net/3/cached/users/twitch/${channelId}`;

const REFRESH_INTERVAL_MS = 10 * 60_000;

const state = {
	emotesByCode: new Map<string, BttvApiEmote>(),
	refreshTimer: null as ReturnType<typeof setInterval> | null,
	initializedChannelId: null as string | null
};

function toImageUrl(id: string): string {
	return `https://cdn.betterttv.net/emote/${id}/2x`;
}

function mergeEmotes(emotes: BttvApiEmote[]): Map<string, BttvApiEmote> {
	const merged = new Map<string, BttvApiEmote>();
	for (const emote of emotes) {
		if (!emote.code || !emote.id) continue;
		merged.set(emote.code, emote);
	}
	return merged;
}

async function fetchJson<T>(url: string): Promise<T> {
	const response = await fetch(url, {
		signal: AbortSignal.timeout(4_000),
		headers: { Accept: 'application/json' }
	});

	if (!response.ok) {
		throw new Error(`BTTV request failed (${response.status}) for ${url}`);
	}

	return (await response.json()) as T;
}

async function refresh(channelId: string): Promise<void> {
	try {
		const [globalEmotes, userData] = await Promise.all([
			fetchJson<BttvApiEmote[]>(BTTV_GLOBAL_URL),
			fetchJson<BttvUserResponse>(BTTV_USER_URL(channelId)).catch(
				() => ({ channelEmotes: [], sharedEmotes: [] }) as BttvUserResponse
			)
		]);

		const channelEmotes = userData.channelEmotes ?? [];
		const sharedEmotes = userData.sharedEmotes ?? [];
		const merged = mergeEmotes([...globalEmotes, ...sharedEmotes, ...channelEmotes]);
		state.emotesByCode = merged;
		console.log(`[hanabi/bttv] Loaded ${merged.size} BTTV emotes`);
	} catch (error) {
		console.warn('[hanabi/bttv] Failed to refresh BTTV emotes', error);
	}
}

export async function startBttv(channelId: string): Promise<void> {
	if (state.initializedChannelId === channelId && state.refreshTimer) return;

	await refresh(channelId);
	state.initializedChannelId = channelId;

	if (state.refreshTimer) {
		clearInterval(state.refreshTimer);
	}

	state.refreshTimer = setInterval(() => {
		void refresh(channelId);
	}, REFRESH_INTERVAL_MS);
}

export function stopBttv(): void {
	if (state.refreshTimer) {
		clearInterval(state.refreshTimer);
		state.refreshTimer = null;
	}
	state.initializedChannelId = null;
	state.emotesByCode.clear();
}

export function findBttvEmotes(message: string): BttvEmoteMatch[] {
	if (state.emotesByCode.size === 0 || !message) return [];

	const matches: BttvEmoteMatch[] = [];
	for (const token of message.matchAll(/\S+/g)) {
		const code = token[0];
		const emote = state.emotesByCode.get(code);
		if (!emote || token.index === undefined) continue;
		const start = token.index;
		const end = start + code.length - 1;
		matches.push({
			id: emote.id,
			name: emote.code,
			start,
			end,
			url: toImageUrl(emote.id)
		});
	}

	return matches;
}
