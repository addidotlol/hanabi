interface SevenTvApiEmoteFile {
	name: string;
}

interface SevenTvApiEmote {
	id: string;
	name: string;
	data?: {
		host?: {
			url?: string;
			files?: SevenTvApiEmoteFile[];
		};
	};
}

interface SevenTvApiSet {
	emotes?: SevenTvApiEmote[];
}

interface SevenTvUserResponse {
	emote_set_id?: string | null;
	emote_set?: {
		id?: string;
	} | null;
	user?: {
		connections?: Array<{
			emote_set_id?: string | null;
			emote_set?: {
				id?: string;
			} | null;
		}>;
	};
}

export interface SevenTvEmoteMatch {
	id: string;
	name: string;
	start: number;
	end: number;
	url: string;
}

const SEVENTV_GLOBAL_SET_URL = 'https://7tv.io/v3/emote-sets/global';
const SEVENTV_USER_URL = (channelId: string) => `https://7tv.io/v3/users/twitch/${channelId}`;
const SEVENTV_SET_URL = (setId: string) => `https://7tv.io/v3/emote-sets/${setId}`;
const REFRESH_INTERVAL_MS = 10 * 60_000;

const state = {
	emotesByCode: new Map<string, SevenTvEmoteMatch>(),
	refreshTimer: null as ReturnType<typeof setInterval> | null,
	initializedChannelId: null as string | null
};

function normalizeCdnUrl(url: string): string {
	if (url.startsWith('//')) return `https:${url}`;
	if (url.startsWith('http://') || url.startsWith('https://')) return url;
	return `https:${url.startsWith('/') ? '' : '/'}${url}`;
}

function toImageUrl(emote: SevenTvApiEmote): string {
	const hostUrl = emote.data?.host?.url;
	if (!hostUrl) return `https://cdn.7tv.app/emote/${emote.id}/2x.webp`;

	const files = emote.data?.host?.files ?? [];
	const preferred =
		files.find((file) => file.name === '2x.webp') ??
		files.find((file) => file.name === '2x.avif') ??
		files.find((file) => file.name === '2x.gif') ??
		files[0];

	return preferred ? `${normalizeCdnUrl(hostUrl)}/${preferred.name}` : normalizeCdnUrl(hostUrl);
}

async function fetchJson<T>(url: string): Promise<T> {
	const response = await fetch(url, {
		signal: AbortSignal.timeout(4_000),
		headers: { Accept: 'application/json' }
	});

	if (!response.ok) {
		throw new Error(`7TV request failed (${response.status}) for ${url}`);
	}

	return (await response.json()) as T;
}

function toEmoteMap(emotes: SevenTvApiEmote[]): Map<string, SevenTvEmoteMatch> {
	const merged = new Map<string, SevenTvEmoteMatch>();
	for (const emote of emotes) {
		if (!emote.name || !emote.id) continue;
		merged.set(emote.name, {
			id: emote.id,
			name: emote.name,
			start: 0,
			end: 0,
			url: toImageUrl(emote)
		});
	}
	return merged;
}

async function refresh(channelId: string): Promise<void> {
	try {
		const [globalSet, userData] = await Promise.all([
			fetchJson<SevenTvApiSet>(SEVENTV_GLOBAL_SET_URL),
			fetchJson<SevenTvUserResponse>(SEVENTV_USER_URL(channelId)).catch(
				() => ({ emote_set: {} }) as SevenTvUserResponse
			)
		]);

		const connectionWithSet = userData.user?.connections?.find(
			(connection) => connection.emote_set_id || connection.emote_set?.id
		);
		const userSetId =
			userData.emote_set_id ??
			userData.emote_set?.id ??
			connectionWithSet?.emote_set_id ??
			connectionWithSet?.emote_set?.id;
		const userSet = userSetId
			? await fetchJson<SevenTvApiSet>(SEVENTV_SET_URL(userSetId)).catch(() => ({ emotes: [] }))
			: { emotes: [] };

		const globalEmotes = globalSet.emotes ?? [];
		const channelEmotes = userSet.emotes ?? [];
		const merged = toEmoteMap([...globalEmotes, ...channelEmotes]);
		state.emotesByCode = merged;
		console.log(`[hanabi/7tv] Loaded ${merged.size} 7TV emotes`);
	} catch (error) {
		console.warn('[hanabi/7tv] Failed to refresh 7TV emotes', error);
	}
}

export async function startSevenTv(channelId: string): Promise<void> {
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

export function stopSevenTv(): void {
	if (state.refreshTimer) {
		clearInterval(state.refreshTimer);
		state.refreshTimer = null;
	}

	state.initializedChannelId = null;
	state.emotesByCode.clear();
}

export function findSevenTvEmotes(message: string): SevenTvEmoteMatch[] {
	if (state.emotesByCode.size === 0 || !message) return [];

	const matches: SevenTvEmoteMatch[] = [];
	for (const token of message.matchAll(/\S+/g)) {
		const code = token[0];
		const emote = state.emotesByCode.get(code);
		if (!emote || token.index === undefined) continue;
		const start = token.index;
		const end = start + code.length - 1;
		matches.push({ ...emote, start, end });
	}

	return matches;
}
