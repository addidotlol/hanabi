import { addClient, removeClient } from '$lib/server/twitch/index.js';
import type { RequestHandler } from './$types.js';

export const GET: RequestHandler = async () => {
	let client: ReturnType<typeof addClient> | null = null;

	const stream = new ReadableStream<Uint8Array>({
		start(controller) {
			client = addClient(controller);

			// Send initial connection comment
			const encoder = new TextEncoder();
			controller.enqueue(encoder.encode(': connected\n\n'));
		},
		cancel() {
			// Fires when the client disconnects (closes tab, etc.)
			if (client) {
				removeClient(client);
				client = null;
			}
		}
	});

	return new Response(stream, {
		headers: {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache',
			Connection: 'keep-alive',
			'X-Accel-Buffering': 'no'
		}
	});
};
