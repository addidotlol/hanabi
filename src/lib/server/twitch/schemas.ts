import { type } from 'arktype';

// ---------------------------------------------------------------------------
// Individual event data schemas
// ---------------------------------------------------------------------------

const chatMessageData = type({
	id: 'string',
	userId: 'string',
	userName: 'string',
	displayName: 'string',
	color: 'string | undefined',
	message: 'string',
	'bttvEmotes?': type({
		id: 'string',
		name: 'string',
		start: 'number',
		end: 'number',
		url: 'string'
	}).array(),
	'seventvEmotes?': type({
		id: 'string',
		name: 'string',
		start: 'number',
		end: 'number',
		url: 'string'
	}).array(),
	'emotes?': type({ id: 'string', name: 'string', start: 'number', end: 'number' }).array(),
	badges: type({ id: 'string', version: 'string' }).array(),
	isFirst: 'boolean',
	timestamp: 'number'
});

const followData = type({
	userId: 'string',
	userName: 'string',
	userDisplayName: 'string',
	followedAt: 'string'
});

const subscriptionData = type({
	userId: 'string',
	userName: 'string',
	userDisplayName: 'string',
	tier: "'1000' | '2000' | '3000'",
	isGift: 'boolean',
	'gifterUserId?': 'string',
	'gifterDisplayName?': 'string',
	'cumulativeMonths?': 'number',
	'durationMonths?': 'number',
	'streakMonths?': 'number',
	'message?': 'string'
});

const raidData = type({
	raiderUserId: 'string',
	raiderDisplayName: 'string',
	viewers: 'number'
});

const cheerData = type({
	userId: 'string',
	userName: 'string',
	userDisplayName: 'string',
	bits: 'number',
	message: 'string',
	isAnonymous: 'boolean'
});

const redemptionData = type({
	id: 'string',
	userId: 'string',
	userName: 'string',
	userDisplayName: 'string',
	rewardId: 'string',
	rewardTitle: 'string',
	rewardCost: 'number',
	'input?': 'string'
});

const streamOnlineData = type({
	broadcasterId: 'string',
	broadcasterDisplayName: 'string',
	startedAt: 'string'
});

const streamOfflineData = type({
	broadcasterId: 'string',
	broadcasterDisplayName: 'string'
});

const hypeTrainContribution = type({
	userId: 'string',
	userDisplayName: 'string',
	type: "'bits' | 'subscription' | 'other'",
	total: 'number'
});

const hypeTrainBeginData = type({
	id: 'string',
	broadcasterId: 'string',
	level: 'number',
	total: 'number',
	progress: 'number',
	goal: 'number',
	topContributions: hypeTrainContribution.array(),
	startedAt: 'string',
	expiresAt: 'string'
});

const hypeTrainProgressData = type({
	id: 'string',
	broadcasterId: 'string',
	level: 'number',
	total: 'number',
	progress: 'number',
	goal: 'number',
	topContributions: hypeTrainContribution.array(),
	startedAt: 'string',
	expiresAt: 'string'
});

const hypeTrainEndData = type({
	id: 'string',
	broadcasterId: 'string',
	level: 'number',
	total: 'number',
	topContributions: hypeTrainContribution.array(),
	startedAt: 'string',
	endedAt: 'string',
	cooldownEndsAt: 'string'
});

const pollChoice = type({
	id: 'string',
	title: 'string',
	votes: 'number',
	channelPointsVotes: 'number'
});

const pollBeginData = type({
	id: 'string',
	broadcasterId: 'string',
	title: 'string',
	choices: pollChoice.array(),
	channelPointsPerVote: 'number',
	startedAt: 'string',
	endsAt: 'string'
});

const pollProgressData = type({
	id: 'string',
	broadcasterId: 'string',
	title: 'string',
	choices: pollChoice.array(),
	channelPointsPerVote: 'number',
	startedAt: 'string',
	endsAt: 'string'
});

const pollEndData = type({
	id: 'string',
	broadcasterId: 'string',
	title: 'string',
	choices: pollChoice.array(),
	status: "'completed' | 'archived' | 'terminated'",
	startedAt: 'string',
	endedAt: 'string'
});

const predictionOutcome = type({
	id: 'string',
	title: 'string',
	users: 'number',
	channelPoints: 'number',
	color: "'BLUE' | 'PINK'"
});

const predictionBeginData = type({
	id: 'string',
	broadcasterId: 'string',
	title: 'string',
	outcomes: predictionOutcome.array(),
	startedAt: 'string',
	locksAt: 'string'
});

const predictionProgressData = type({
	id: 'string',
	broadcasterId: 'string',
	title: 'string',
	outcomes: predictionOutcome.array(),
	startedAt: 'string',
	locksAt: 'string'
});

const predictionLockData = type({
	id: 'string',
	broadcasterId: 'string',
	title: 'string',
	outcomes: predictionOutcome.array(),
	startedAt: 'string',
	lockedAt: 'string'
});

const predictionEndData = type({
	id: 'string',
	broadcasterId: 'string',
	title: 'string',
	outcomes: predictionOutcome.array(),
	status: "'resolved' | 'canceled'",
	'winningOutcomeId?': 'string',
	startedAt: 'string',
	endedAt: 'string'
});

// ---------------------------------------------------------------------------
// Discriminated event wrappers
// ---------------------------------------------------------------------------

export const chatMessageEvent = type({ type: "'chat.message'", data: chatMessageData });
export const followEvent = type({ type: "'follow'", data: followData });
export const subscriptionEvent = type({ type: "'subscription'", data: subscriptionData });
export const raidEvent = type({ type: "'raid'", data: raidData });
export const cheerEvent = type({ type: "'cheer'", data: cheerData });
export const redemptionEvent = type({ type: "'redemption'", data: redemptionData });
export const streamOnlineEvent = type({ type: "'stream.online'", data: streamOnlineData });
export const streamOfflineEvent = type({ type: "'stream.offline'", data: streamOfflineData });
export const hypeTrainBeginEvent = type({
	type: "'hype_train.begin'",
	data: hypeTrainBeginData
});
export const hypeTrainProgressEvent = type({
	type: "'hype_train.progress'",
	data: hypeTrainProgressData
});
export const hypeTrainEndEvent = type({ type: "'hype_train.end'", data: hypeTrainEndData });
export const pollBeginEvent = type({ type: "'poll.begin'", data: pollBeginData });
export const pollProgressEvent = type({ type: "'poll.progress'", data: pollProgressData });
export const pollEndEvent = type({ type: "'poll.end'", data: pollEndData });
export const predictionBeginEvent = type({
	type: "'prediction.begin'",
	data: predictionBeginData
});
export const predictionProgressEvent = type({
	type: "'prediction.progress'",
	data: predictionProgressData
});
export const predictionLockEvent = type({
	type: "'prediction.lock'",
	data: predictionLockData
});
export const predictionEndEvent = type({ type: "'prediction.end'", data: predictionEndData });

// ---------------------------------------------------------------------------
// Union of all events
// ---------------------------------------------------------------------------

export const twitchEvent = chatMessageEvent
	.or(followEvent)
	.or(subscriptionEvent)
	.or(raidEvent)
	.or(cheerEvent)
	.or(redemptionEvent)
	.or(streamOnlineEvent)
	.or(streamOfflineEvent)
	.or(hypeTrainBeginEvent)
	.or(hypeTrainProgressEvent)
	.or(hypeTrainEndEvent)
	.or(pollBeginEvent)
	.or(pollProgressEvent)
	.or(pollEndEvent)
	.or(predictionBeginEvent)
	.or(predictionProgressEvent)
	.or(predictionLockEvent)
	.or(predictionEndEvent);

// ---------------------------------------------------------------------------
// Inferred types for use across the app
// ---------------------------------------------------------------------------

export type TwitchEvent = typeof twitchEvent.infer;
export type ChatMessageEvent = typeof chatMessageEvent.infer;
export type FollowEvent = typeof followEvent.infer;
export type SubscriptionEvent = typeof subscriptionEvent.infer;
export type RaidEvent = typeof raidEvent.infer;
export type CheerEvent = typeof cheerEvent.infer;
export type RedemptionEvent = typeof redemptionEvent.infer;
export type StreamOnlineEvent = typeof streamOnlineEvent.infer;
export type StreamOfflineEvent = typeof streamOfflineEvent.infer;
export type HypeTrainBeginEvent = typeof hypeTrainBeginEvent.infer;
export type HypeTrainProgressEvent = typeof hypeTrainProgressEvent.infer;
export type HypeTrainEndEvent = typeof hypeTrainEndEvent.infer;
export type PollBeginEvent = typeof pollBeginEvent.infer;
export type PollProgressEvent = typeof pollProgressEvent.infer;
export type PollEndEvent = typeof pollEndEvent.infer;
export type PredictionBeginEvent = typeof predictionBeginEvent.infer;
export type PredictionProgressEvent = typeof predictionProgressEvent.infer;
export type PredictionLockEvent = typeof predictionLockEvent.infer;
export type PredictionEndEvent = typeof predictionEndEvent.infer;

export type TwitchEventType = TwitchEvent['type'];
