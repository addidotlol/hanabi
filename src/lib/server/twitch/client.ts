import { ApiClient } from '@twurple/api';
import { ChatClient } from '@twurple/chat';
import { EventSubWsListener } from '@twurple/eventsub-ws';
import type { RefreshingAuthProvider } from '@twurple/auth';
import { ResultAsync } from 'neverthrow';
import { broadcastValidated } from './sse.js';
import { findBttvEmotes, startBttv, stopBttv } from './bttv.js';
import { findSevenTvEmotes, startSevenTv, stopSevenTv } from './seventv.js';
import type { TwitchEvent } from './schemas.js';

// ---------------------------------------------------------------------------
// Singleton instances
// ---------------------------------------------------------------------------

let apiClient: ApiClient | null = null;
let chatClient: ChatClient | null = null;
let eventSubListener: EventSubWsListener | null = null;
let keepAliveInterval: ReturnType<typeof setInterval> | null = null;

async function cleanupExistingEventSubSubscriptions(
	client: ApiClient,
	userId: string
): Promise<void> {
	const subscriptions = await client.eventSub.getSubscriptionsPaginated().getAll();
	const staleSubscriptions = subscriptions.filter((subscription) => {
		if (subscription.transportMethod !== 'websocket') {
			return false;
		}

		return Object.values(subscription.condition).some((value) => value === userId);
	});

	if (staleSubscriptions.length === 0) {
		return;
	}

	await Promise.allSettled(staleSubscriptions.map((subscription) => subscription.unsubscribe()));
	console.log(
		`[hanabi/eventsub] Removed ${staleSubscriptions.length} stale EventSub subscriptions for user ${userId}`
	);
}

export function getApiClient(): ApiClient | null {
	return apiClient;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Emit a validated event to SSE clients. */
function emit(event: TwitchEvent): void {
	broadcastValidated(event);
}

// ---------------------------------------------------------------------------
// Chat client setup (IRC-based events)
// ---------------------------------------------------------------------------

function setupChatListeners(chat: ChatClient, channel: string): void {
	chat.onMessage((_channel, _user, _message, msg) => {
		const bttvEmotes = findBttvEmotes(msg.text);
		const seventvEmotes = findSevenTvEmotes(msg.text);

		emit({
			type: 'chat.message',
			data: {
				id: msg.id,
				userId: msg.userInfo.userId,
				userName: msg.userInfo.userName,
				displayName: msg.userInfo.displayName,
				color: msg.userInfo.color ?? undefined,
				message: msg.text,
				bttvEmotes,
				seventvEmotes,
				emotes: msg.emoteOffsets
					? Array.from(msg.emoteOffsets.entries()).map(([id, ranges]) => ({
							id,
							name: ranges[0]
								? msg.text.slice(
										Number(ranges[0].split('-')[0]),
										Number(ranges[0].split('-')[1]) + 1
									)
								: id,
							start: Number(ranges[0]?.split('-')[0] ?? 0),
							end: Number(ranges[0]?.split('-')[1] ?? 0)
						}))
					: [],
				badges: Array.from(msg.userInfo.badges.entries()).map(([id, version]) => ({
					id,
					version
				})),
				isFirst: msg.isFirst,
				timestamp: msg.date.getTime()
			}
		});
	});

	chat.onSub((_channel, user, subInfo) => {
		emit({
			type: 'subscription',
			data: {
				userId: subInfo.userId,
				userName: user,
				userDisplayName: subInfo.displayName,
				tier: subInfo.plan as '1000' | '2000' | '3000',
				isGift: false,
				message: subInfo.message
			}
		});
	});

	chat.onResub((_channel, user, subInfo) => {
		emit({
			type: 'subscription',
			data: {
				userId: subInfo.userId,
				userName: user,
				userDisplayName: subInfo.displayName,
				tier: subInfo.plan as '1000' | '2000' | '3000',
				isGift: false,
				cumulativeMonths: subInfo.months,
				streakMonths: subInfo.streak,
				message: subInfo.message
			}
		});
	});

	chat.onSubGift((_channel, user, subInfo) => {
		emit({
			type: 'subscription',
			data: {
				userId: subInfo.userId,
				userName: user,
				userDisplayName: subInfo.displayName,
				tier: subInfo.plan as '1000' | '2000' | '3000',
				isGift: true,
				gifterUserId: subInfo.gifterUserId,
				gifterDisplayName: subInfo.gifterDisplayName,
				durationMonths: subInfo.months
			}
		});
	});

	chat.onRaid((_channel, user, raidInfo) => {
		emit({
			type: 'raid',
			data: {
				raiderUserId: user,
				raiderDisplayName: raidInfo.displayName,
				viewers: raidInfo.viewerCount
			}
		});
	});

	console.log(`[hanabi/chat] Listening to chat events in #${channel}`);
}

// ---------------------------------------------------------------------------
// EventSub setup (WebSocket-based events)
// ---------------------------------------------------------------------------

function setupEventSubListeners(listener: EventSubWsListener, userId: string): void {
	// Follows
	listener.onChannelFollow(userId, userId, (event) => {
		emit({
			type: 'follow',
			data: {
				userId: event.userId,
				userName: event.userName,
				userDisplayName: event.userDisplayName,
				followedAt: event.followDate.toISOString()
			}
		});
	});

	// Cheers / Bits
	listener.onChannelCheer(userId, (event) => {
		emit({
			type: 'cheer',
			data: {
				userId: event.userId ?? 'anonymous',
				userName: event.userName ?? 'anonymous',
				userDisplayName: event.userDisplayName ?? 'Anonymous',
				bits: event.bits,
				message: event.message,
				isAnonymous: event.isAnonymous
			}
		});
	});

	// Channel point redemptions
	listener.onChannelRedemptionAdd(userId, (event) => {
		emit({
			type: 'redemption',
			data: {
				id: event.id,
				userId: event.userId,
				userName: event.userName,
				userDisplayName: event.userDisplayName,
				rewardId: event.rewardId,
				rewardTitle: event.rewardTitle,
				rewardCost: event.rewardCost,
				input: event.input || undefined
			}
		});
	});

	// Stream online/offline
	listener.onStreamOnline(userId, (event) => {
		emit({
			type: 'stream.online',
			data: {
				broadcasterId: event.broadcasterId,
				broadcasterDisplayName: event.broadcasterDisplayName,
				startedAt: event.startDate?.toISOString() ?? new Date().toISOString()
			}
		});
	});

	listener.onStreamOffline(userId, (event) => {
		emit({
			type: 'stream.offline',
			data: {
				broadcasterId: event.broadcasterId,
				broadcasterDisplayName: event.broadcasterDisplayName
			}
		});
	});

	// Hype Train (V2 API)
	listener.onChannelHypeTrainBeginV2(userId, (event) => {
		emit({
			type: 'hype_train.begin',
			data: {
				id: event.id,
				broadcasterId: event.broadcasterId,
				level: event.level,
				total: event.total,
				progress: event.progress,
				goal: event.goal,
				topContributions: event.topContributors.map((c) => ({
					userId: c.userId,
					userDisplayName: c.userDisplayName,
					type: c.type as 'bits' | 'subscription' | 'other',
					total: c.total
				})),
				startedAt: event.startDate.toISOString(),
				expiresAt: event.expiryDate.toISOString()
			}
		});
	});

	listener.onChannelHypeTrainProgressV2(userId, (event) => {
		emit({
			type: 'hype_train.progress',
			data: {
				id: event.id,
				broadcasterId: event.broadcasterId,
				level: event.level,
				total: event.total,
				progress: event.progress,
				goal: event.goal,
				topContributions: event.topContributors.map((c) => ({
					userId: c.userId,
					userDisplayName: c.userDisplayName,
					type: c.type as 'bits' | 'subscription' | 'other',
					total: c.total
				})),
				startedAt: event.startDate.toISOString(),
				expiresAt: event.expiryDate.toISOString()
			}
		});
	});

	listener.onChannelHypeTrainEndV2(userId, (event) => {
		emit({
			type: 'hype_train.end',
			data: {
				id: event.id,
				broadcasterId: event.broadcasterId,
				level: event.level,
				total: event.total,
				topContributions: event.topContributors.map((c) => ({
					userId: c.userId,
					userDisplayName: c.userDisplayName,
					type: c.type as 'bits' | 'subscription' | 'other',
					total: c.total
				})),
				startedAt: event.startDate.toISOString(),
				endedAt: event.endDate.toISOString(),
				cooldownEndsAt: event.cooldownEndDate.toISOString()
			}
		});
	});

	// Polls
	listener.onChannelPollBegin(userId, (event) => {
		emit({
			type: 'poll.begin',
			data: {
				id: event.id,
				broadcasterId: event.broadcasterId,
				title: event.title,
				choices: event.choices.map((c) => ({
					id: c.id,
					title: c.title,
					votes: 0,
					channelPointsVotes: 0
				})),
				channelPointsPerVote: event.channelPointsPerVote,
				startedAt: event.startDate.toISOString(),
				endsAt: event.endDate.toISOString()
			}
		});
	});

	listener.onChannelPollProgress(userId, (event) => {
		emit({
			type: 'poll.progress',
			data: {
				id: event.id,
				broadcasterId: event.broadcasterId,
				title: event.title,
				choices: event.choices.map((c) => ({
					id: c.id,
					title: c.title,
					votes: c.totalVotes,
					channelPointsVotes: c.channelPointsVotes
				})),
				channelPointsPerVote: event.channelPointsPerVote,
				startedAt: event.startDate.toISOString(),
				endsAt: event.endDate.toISOString()
			}
		});
	});

	listener.onChannelPollEnd(userId, (event) => {
		emit({
			type: 'poll.end',
			data: {
				id: event.id,
				broadcasterId: event.broadcasterId,
				title: event.title,
				choices: event.choices.map((c) => ({
					id: c.id,
					title: c.title,
					votes: c.totalVotes,
					channelPointsVotes: c.channelPointsVotes
				})),
				status: event.status as 'completed' | 'archived' | 'terminated',
				startedAt: event.startDate.toISOString(),
				endedAt: event.endDate.toISOString()
			}
		});
	});

	// Predictions
	listener.onChannelPredictionBegin(userId, (event) => {
		emit({
			type: 'prediction.begin',
			data: {
				id: event.id,
				broadcasterId: event.broadcasterId,
				title: event.title,
				outcomes: event.outcomes.map((o) => ({
					id: o.id,
					title: o.title,
					users: 0,
					channelPoints: 0,
					color: o.color.toUpperCase() as 'BLUE' | 'PINK'
				})),
				startedAt: event.startDate.toISOString(),
				locksAt: event.lockDate.toISOString()
			}
		});
	});

	listener.onChannelPredictionProgress(userId, (event) => {
		emit({
			type: 'prediction.progress',
			data: {
				id: event.id,
				broadcasterId: event.broadcasterId,
				title: event.title,
				outcomes: event.outcomes.map((o) => ({
					id: o.id,
					title: o.title,
					users: o.users,
					channelPoints: o.channelPoints,
					color: o.color.toUpperCase() as 'BLUE' | 'PINK'
				})),
				startedAt: event.startDate.toISOString(),
				locksAt: event.lockDate.toISOString()
			}
		});
	});

	listener.onChannelPredictionLock(userId, (event) => {
		emit({
			type: 'prediction.lock',
			data: {
				id: event.id,
				broadcasterId: event.broadcasterId,
				title: event.title,
				outcomes: event.outcomes.map((o) => ({
					id: o.id,
					title: o.title,
					users: o.users,
					channelPoints: o.channelPoints,
					color: o.color.toUpperCase() as 'BLUE' | 'PINK'
				})),
				startedAt: event.startDate.toISOString(),
				lockedAt: event.lockDate.toISOString()
			}
		});
	});

	listener.onChannelPredictionEnd(userId, (event) => {
		emit({
			type: 'prediction.end',
			data: {
				id: event.id,
				broadcasterId: event.broadcasterId,
				title: event.title,
				outcomes: event.outcomes.map((o) => ({
					id: o.id,
					title: o.title,
					users: o.users,
					channelPoints: o.channelPoints,
					color: o.color.toUpperCase() as 'BLUE' | 'PINK'
				})),
				status: event.status as 'resolved' | 'canceled',
				winningOutcomeId: event.winningOutcomeId ?? undefined,
				startedAt: event.startDate.toISOString(),
				endedAt: event.endDate.toISOString()
			}
		});
	});

	console.log(`[hanabi/eventsub] Subscribed to all EventSub events for user ${userId}`);
}

// ---------------------------------------------------------------------------
// Start / stop all clients
// ---------------------------------------------------------------------------

export function startClients(
	authProvider: RefreshingAuthProvider,
	userId: string,
	channel: string
): ResultAsync<void, Error> {
	return ResultAsync.fromPromise(
		(async () => {
			if (chatClient || eventSubListener?.isActive) {
				console.log('[hanabi] Twitch clients already running; skipping duplicate startup');
				return;
			}

			// API client
			apiClient = new ApiClient({ authProvider });
			await cleanupExistingEventSubSubscriptions(apiClient, userId);

			// Chat client (IRC)
			chatClient = new ChatClient({
				authProvider,
				channels: [channel]
			});
			await startBttv(userId);
			await startSevenTv(userId);
			setupChatListeners(chatClient, channel);
			await chatClient.connect();
			console.log(`[hanabi/chat] Connected to IRC channel #${channel}`);

			// EventSub WebSocket listener
			eventSubListener = new EventSubWsListener({ apiClient });
			setupEventSubListeners(eventSubListener, userId);
			eventSubListener.start();
			console.log('[hanabi/eventsub] EventSub WebSocket listener started');

			// Keep-alive ping every 30s
			const { sendKeepAlive } = await import('./sse.js');
			keepAliveInterval = setInterval(() => sendKeepAlive(), 30_000);
		})(),
		(e) => new Error(`Failed to start Twitch clients: ${e}`)
	);
}

export async function stopClients(): Promise<void> {
	if (keepAliveInterval) {
		clearInterval(keepAliveInterval);
		keepAliveInterval = null;
	}

	if (eventSubListener) {
		eventSubListener.stop();
		eventSubListener = null;
		console.log('[hanabi/eventsub] EventSub listener stopped');
	}

	if (chatClient) {
		chatClient.quit();
		chatClient = null;
		console.log('[hanabi/chat] Chat client disconnected');
	}

	stopBttv();
	stopSevenTv();

	apiClient = null;
}
