import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { readHotkeys, getRuntimeHotkeyBindings } from '$lib/server/hotkeys.js';

export const GET: RequestHandler = async () => {
	const bindings = await readHotkeys();
	const runtimeBindings = getRuntimeHotkeyBindings(bindings);

	const signature = runtimeBindings
		.map((b) => `${b.id}:${b.action}:${b.combo}:${b.modifiers}:${b.vk}`)
		.join('|');

	return json({
		signature,
		bindings: runtimeBindings
	});
};
