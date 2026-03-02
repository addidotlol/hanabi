import type { TwitchEvent, TwitchEventType } from '$lib/server/twitch/schemas.js';

// ---------------------------------------------------------------------------
// useTwitchEvents - Svelte 5 rune-based hook for consuming SSE events
//
// Usage in a .svelte component:
//   const events = useTwitchEvents();
//   // events.connected - boolean, whether the SSE connection is open
//   // events.latest    - the latest event received (any type)
//   // events.latestByType['chat.message'] - latest chat message
//   // events.history   - rolling buffer of recent events
// ---------------------------------------------------------------------------

type EventHandler = (event: TwitchEvent) => void;

const MAX_HISTORY = 200;

export function useTwitchEvents() {
	let connected = $state(false);
	let latest = $state<TwitchEvent | null>(null);
	let latestByType = $state<Partial<Record<TwitchEventType, TwitchEvent>>>({});
	let history = $state<TwitchEvent[]>([]);
	let eventSource: EventSource | null = null;
	const handlers = new Set<EventHandler>();

	// All event types we listen for
	const eventTypes: TwitchEventType[] = [
		'chat.message',
		'follow',
		'subscription',
		'raid',
		'cheer',
		'redemption',
		'stream.online',
		'stream.offline',
		'hype_train.begin',
		'hype_train.progress',
		'hype_train.end',
		'poll.begin',
		'poll.progress',
		'poll.end',
		'prediction.begin',
		'prediction.progress',
		'prediction.lock',
		'prediction.end'
	];

	function handleEvent(raw: MessageEvent) {
		try {
			const parsed: TwitchEvent = JSON.parse(raw.data);
			latest = parsed;
			latestByType = { ...latestByType, [parsed.type]: parsed };
			history = [...history.slice(-(MAX_HISTORY - 1)), parsed];
			for (const handler of handlers) {
				try {
					handler(parsed);
				} catch (e) {
					console.error('[hanabi/sse] Handler error:', e);
				}
			}
		} catch (e) {
			console.error('[hanabi/sse] Failed to parse event:', e);
		}
	}

	function connect() {
		if (eventSource) return;

		eventSource = new EventSource('/api/events');

		eventSource.onopen = () => {
			connected = true;
		};

		eventSource.onerror = () => {
			connected = false;
			// EventSource auto-reconnects, so we just update state
		};

		// Register a listener for each event type
		for (const type of eventTypes) {
			eventSource.addEventListener(type, handleEvent);
		}
	}

	function disconnect() {
		if (eventSource) {
			eventSource.close();
			eventSource = null;
			connected = false;
		}
	}

	function onEvent(handler: EventHandler): () => void {
		handlers.add(handler);
		return () => handlers.delete(handler);
	}

	function clearHistory() {
		history = [];
	}

	// Auto-connect when the hook is created (client-side only)
	if (typeof window !== 'undefined') {
		connect();
	}

	return {
		get connected() {
			return connected;
		},
		get latest() {
			return latest;
		},
		get latestByType() {
			return latestByType;
		},
		get history() {
			return history;
		},
		connect,
		disconnect,
		onEvent,
		clearHistory
	};
}
