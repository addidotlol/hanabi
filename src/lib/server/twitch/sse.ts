import { ok, err, type Result } from 'neverthrow';
import { twitchEvent, type TwitchEvent } from './schemas.js';
import { type } from 'arktype';

// ---------------------------------------------------------------------------
// SSE connection manager
//
// Holds a set of connected clients (ReadableStream controllers) and
// broadcasts validated TwitchEvents to all of them as SSE messages.
// ---------------------------------------------------------------------------

type Client = {
	controller: ReadableStreamDefaultController<Uint8Array>;
	connectedAt: number;
};

const clients = new Set<Client>();
const encoder = new TextEncoder();

export function addClient(controller: ReadableStreamDefaultController<Uint8Array>): Client {
	const client: Client = { controller, connectedAt: Date.now() };
	clients.add(client);
	console.log(`[hanabi/sse] Client connected (total: ${clients.size})`);
	return client;
}

export function removeClient(client: Client): void {
	clients.delete(client);
	console.log(`[hanabi/sse] Client disconnected (total: ${clients.size})`);
}

export function getClientCount(): number {
	return clients.size;
}

/** Format a TwitchEvent as an SSE message string. */
function formatSSE(event: TwitchEvent): string {
	return `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
}

/**
 * Validate and broadcast an event to all connected SSE clients.
 * Returns Ok with the number of clients sent to, or Err if validation fails.
 */
export function broadcast(raw: unknown): Result<number, Error> {
	const parsed = twitchEvent(raw);

	if (parsed instanceof type.errors) {
		return err(new Error(`Event validation failed: ${parsed.summary}`));
	}

	const message = encoder.encode(formatSSE(parsed));
	let sent = 0;

	for (const client of clients) {
		try {
			client.controller.enqueue(message);
			sent++;
		} catch {
			// Client likely disconnected, clean up
			clients.delete(client);
		}
	}

	return ok(sent);
}

/**
 * Send a raw pre-validated event to all clients. Use when you've already
 * validated the event and want to skip re-validation for performance.
 */
export function broadcastValidated(event: TwitchEvent): number {
	const message = encoder.encode(formatSSE(event));
	let sent = 0;

	for (const client of clients) {
		try {
			client.controller.enqueue(message);
			sent++;
		} catch {
			clients.delete(client);
		}
	}

	return sent;
}

/**
 * Broadcast a custom (non-Twitch) SSE event to all clients.
 * Used for hotkey actions and other app-level events.
 */
export function broadcastAction(eventName: string, data: unknown): number {
	const msg = encoder.encode(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
	let sent = 0;

	for (const client of clients) {
		try {
			client.controller.enqueue(msg);
			sent++;
		} catch {
			clients.delete(client);
		}
	}

	return sent;
}

/**
 * Send a comment (keep-alive) to all clients.
 * SSE comments start with ':' and are ignored by EventSource.
 */
export function sendKeepAlive(): void {
	const message = encoder.encode(': keepalive\n\n');
	for (const client of clients) {
		try {
			client.controller.enqueue(message);
		} catch {
			clients.delete(client);
		}
	}
}
