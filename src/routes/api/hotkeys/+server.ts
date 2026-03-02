import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import type { HotkeyConfig } from '$lib/hotkeys.js';
import { readHotkeys, writeHotkeys } from '$lib/server/hotkeys.js';

export const GET: RequestHandler = async () => {
	const data = await readHotkeys();
	return json(data);
};

export const PUT: RequestHandler = async ({ request }) => {
	const body = await request.json();

	if (!Array.isArray(body)) {
		return json({ error: 'Expected an array of hotkey bindings' }, { status: 400 });
	}

	// Validate each binding has required fields
	const validated: HotkeyConfig = body
		.filter(
			(b: unknown): b is { id: string; action: string; combo: string } =>
				typeof b === 'object' &&
				b !== null &&
				typeof (b as Record<string, unknown>).id === 'string' &&
				typeof (b as Record<string, unknown>).action === 'string' &&
				typeof (b as Record<string, unknown>).combo === 'string'
		)
		.map((b) => ({
			id: b.id,
			action: b.action as HotkeyConfig[number]['action'],
			combo: b.combo
		}));

	await writeHotkeys(validated);
	return json(validated);
};
